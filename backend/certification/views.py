import json
import logging
import os
from datetime import date

from django.conf import settings
from django.core.exceptions import RequestDataTooBig
from django.core.files.storage import default_storage
from django.db import connection, transaction
from django.db.models.deletion import ProtectedError
from django.db.models import Exists, OuterRef
from django.db.utils import OperationalError, ProgrammingError
from django.http import JsonResponse
from django.utils.dateparse import parse_date
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .models import Certification, Registration, Certificate
from users.permissions import is_staff_user, staff_required


FIXED_DOC_FIELDS = {
    'doc_ktp': 'ktp',
    'doc_ijazah': 'ijazah',
    'doc_foto': 'foto',
    'doc_cv': 'cv',
}
FIXED_DOC_KEYS = {key: field for field, key in FIXED_DOC_FIELDS.items()}
ADMIN_PASSED_STATUSES = {'lulus_admin', 'kompeten', 'belum_kompeten', 'selesai'}

ADMIN_PASSED_NOTE = (
    'Selamat, berkas administrasi Anda sudah sesuai. '
    'Silakan bergabung ke grup WhatsApp untuk informasi selanjutnya. '
    'Pastikan nomor WhatsApp sesuai data pendaftaran dan tunggu persetujuan admin.'
)

NOT_COMPETENT_NOTE = (
    'Terima kasih sudah mengikuti asesmen. Hasil saat ini belum kompeten, '
    'tetap semangat dan silakan persiapkan diri untuk kesempatan berikutnya.'
)

DEFAULT_REQUIRED_DOCS = ['ktp', 'ijazah', 'foto', 'cv']
EDUCATION_ORDER = ['SMA/SMK', 'D3', 'D4', 'S1', 'S2', 'S3']
MAX_PROGRAM_COVER_SIZE = int(os.environ.get('MAX_UPLOAD_SIZE_MB', 10)) * 1024 * 1024

REQUIRED_APPLICANT_FIELDS = {
    'nama_lengkap': 'Nama Lengkap',
    'nik': 'Nomor KTP / Paspor',
    'jenis_kelamin': 'Jenis Kelamin',
    'tempat_lahir': 'Tempat Lahir',
    'tanggal_lahir': 'Tanggal Lahir',
    'kebangsaan': 'Kebangsaan',
    'nomor_hp': 'Nomor HP / WhatsApp',
    'alamat': 'Alamat',
    'pendidikan_terakhir': 'Pendidikan Terakhir',
    'perusahaan': 'Nama Perusahaan',
    'alamat_perusahaan': 'Alamat Perusahaan',
    'jabatan': 'Jabatan',
}

logger = logging.getLogger(__name__)


def parse_body(request):
    if request.content_type and 'application/json' in request.content_type:
        try:
            return json.loads(request.body.decode('utf-8') or '{}')
        except json.JSONDecodeError:
            return {}
    return request.POST.dict()


def absolute_url(request, file_or_path):
    if not file_or_path:
        return None
    try:
        url = file_or_path.url if hasattr(file_or_path, 'url') else default_storage.url(str(file_or_path))
        return url if url.startswith('http') else request.build_absolute_uri(url)
    except Exception as exc:
        logger.warning('Failed to generate absolute URL for %s: %s', file_or_path, exc)
        return None


def parse_json_field(raw, fallback):
    if raw in (None, ''):
        return fallback
    try:
        return json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        return fallback


def format_rupiah(value):
    try:
        return f"Rp{int(value):,}".replace(",", ".")
    except (TypeError, ValueError):
        return "Rp0"


def parse_int_field(value, default=0):
    if value in (None, ''):
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        raise ValueError('Nilai angka tidak valid.')


def parse_price_field(value, default=0):
    if value in (None, ''):
        return default
    try:
        return int(value)
    except (TypeError, ValueError):
        raise ValueError('Harga harus berupa angka.')


def education_rank(value):
    try:
        return EDUCATION_ORDER.index(value)
    except ValueError:
        return -1


def meets_min_education(value, min_education):
    min_rank = education_rank(min_education)
    if min_rank < 0:
        return True
    return education_rank(value) >= min_rank


def attach_program_cover(program, uploaded_file):
    if not uploaded_file:
        return None

    try:
        program.cover_image = uploaded_file
        program.save(update_fields=['cover_image'])
        return None
    except Exception:
        logger.exception('Failed to upload cover image for certification program %s', program.id_program)
        return 'Skema tersimpan, tetapi gambar sampul gagal diunggah. Silakan edit skema dan unggah gambar lagi.'


def validate_program_cover(uploaded_file):
    if not uploaded_file:
        return None
    from django.core.exceptions import ValidationError
    from config.file_compression import compress_and_validate_file
    try:
        return compress_and_validate_file(uploaded_file)
    except ValidationError as exc:
        raise ValueError(exc.message)


def validate_program_payload(request):
    title = request.POST.get('title', '').strip()
    description = request.POST.get('description', '').strip()

    if not title:
        raise ValueError('Judul skema wajib diisi.')
    if not description:
        raise ValueError('Deskripsi wajib diisi.')

    return {
        'title': title,
        'description': description,
        'min_education': request.POST.get('min_education') or 'D3',
        'min_experience_years': parse_int_field(request.POST.get('min_experience_years'), 0),
        'member_price': parse_price_field(request.POST.get('member_price'), 0),
        'nonmember_price': parse_price_field(request.POST.get('nonmember_price'), 0),
        'whatsapp_group_link': request.POST.get('whatsapp_group_link', '').strip() or None,
        'estimated_cost': parse_price_field(
            request.POST.get('estimated_cost') or request.POST.get('nonmember_price') or request.POST.get('member_price'),
            0,
        ),
        'is_active': request.POST.get('is_active', 'true').lower() not in ('false', '0'),
        'required_docs': parse_json_field(request.POST.get('required_docs'), []),
        'assessment_methods': parse_json_field(request.POST.get('assessment_methods'), []),
    }


def safe_delete_storage_path(path, label):
    if not path:
        return
    try:
        default_storage.delete(path)
    except Exception:
        logger.warning('Failed to delete %s from storage: %s', label, path, exc_info=True)


def safe_delete_file_field(file_field, label):
    if not file_field:
        return
    try:
        name = getattr(file_field, 'name', '')
        if name:
            file_field.delete(save=False)
    except Exception:
        logger.warning('Failed to delete %s file from storage', label, exc_info=True)


def delete_extra_docs(pend):
    for doc in pend.extra_docs or []:
        if not isinstance(doc, dict):
            continue
        path = doc.get('path')
        safe_delete_storage_path(path, f'extra certification document {doc.get("key", "")}'.strip())
    pend.extra_docs = []


def delete_pendaftaran(pend):
    delete_extra_docs(pend)
    safe_delete_file_field(pend.doc_ktp, 'KTP document')
    safe_delete_file_field(pend.doc_ijazah, 'ijazah document')
    safe_delete_file_field(pend.doc_foto, 'foto document')
    safe_delete_file_field(pend.doc_cv, 'CV document')
    safe_delete_file_field(pend.assessment_result_file, 'assessment result')
    if hasattr(pend, 'certificate'):
        safe_delete_file_field(pend.certificate.file, 'sertifikat')
    pend.delete()


def delete_program_registrations(program):
    registrations = list(
        Registration.objects.filter(id_program=program).prefetch_related('certificate')
    )
    for pend in registrations:
        delete_pendaftaran(pend)
    return len(registrations)


def delete_program_record(program):
    program_table = connection.ops.quote_name(Certification._meta.db_table)
    program_pk = connection.ops.quote_name('id_program')
    cover_column = connection.ops.quote_name('cover_image')

    with connection.cursor() as cursor:
        cursor.execute(
            f'UPDATE {program_table} SET {cover_column} = NULL WHERE {program_pk} = %s',
            [program.id_program],
        )
        cursor.execute(
            f'DELETE FROM {program_table} WHERE {program_pk} = %s',
            [program.id_program],
        )


def save_extra_docs(request, pend):
    extras = {doc.get('key'): doc for doc in (pend.extra_docs or []) if doc.get('key')}

    for field, uploaded in request.FILES.items():
        if field in FIXED_DOC_FIELDS or not field.startswith('doc_'):
            continue

        key = field.removeprefix('doc_')
        previous = extras.get(key)
        if previous and previous.get('path'):
            safe_delete_storage_path(previous['path'], f'extra certification document {key}')

        from config.file_compression import compress_and_validate_file
        compressed_file = compress_and_validate_file(uploaded)

        safe_name = os.path.basename(compressed_file.name)
        path = default_storage.save(f'cert_docs/extra/{pend.id_pendaftaran}/{key}/{safe_name}', compressed_file)
        extras[key] = {
            'key': key,
            'name': compressed_file.name,
            'path': path,
        }

    pend.extra_docs = list(extras.values())


def remove_uploaded_docs(request, pend):
    remove_docs = parse_json_field(
        request.POST.get('remove_docs') or request.POST.get('deleted_docs'),
        [],
    )
    if not isinstance(remove_docs, list):
        return

    remove_keys = {str(key) for key in remove_docs}
    for key in remove_keys:
        field = FIXED_DOC_KEYS.get(key)
        if not field:
            continue
        current = getattr(pend, field)
        safe_delete_file_field(current, f'{key} document')
        setattr(pend, field, None)

    kept_extra_docs = []
    for doc in pend.extra_docs or []:
        if not isinstance(doc, dict):
            continue
        if doc.get('key') in remove_keys:
            safe_delete_storage_path(doc.get('path'), f'extra certification document {doc.get("key", "")}'.strip())
            continue
        kept_extra_docs.append(doc)
    pend.extra_docs = kept_extra_docs


def replace_uploaded_files(request, pend):
    for field in FIXED_DOC_FIELDS:
        if request.FILES.get(field):
            current = getattr(pend, field)
            if current:
                safe_delete_file_field(current, field)
            from config.file_compression import compress_and_validate_file
            compressed_file = compress_and_validate_file(request.FILES[field])
            setattr(pend, field, compressed_file)
    save_extra_docs(request, pend)


def missing_required_fields(request, program=None, existing=None, require_docs=False):
    missing = []
    program = program or getattr(existing, 'id_program', None)
    for field, label in REQUIRED_APPLICANT_FIELDS.items():
        value = request.POST.get(field)
        if value is None and existing is not None:
            value = getattr(existing, field, '')
        if not str(value or '').strip():
            missing.append(label)

    pendidikan = request.POST.get('pendidikan_terakhir')
    if pendidikan is None and existing is not None:
        pendidikan = getattr(existing, 'pendidikan_terakhir', '')
    if program and pendidikan and not meets_min_education(pendidikan, program.min_education):
        missing.append(f'Pendidikan Terakhir minimal {program.min_education}')

    if require_docs:
        docs = program.required_docs if program and program.required_docs else DEFAULT_REQUIRED_DOCS
        for doc_key in docs:
            if not request.FILES.get(f'doc_{doc_key}'):
                missing.append(format_doc_label(doc_key))

    return missing


def format_doc_label(key):
    labels = {
        'ktp': 'KTP / Paspor',
        'ijazah': 'Ijazah Pendidikan Terakhir',
        'foto': 'Pas Foto Terbaru',
        'cv': 'CV / Daftar Riwayat Hidup',
    }
    return labels.get(key, key.replace('_', ' ').title())


def update_pendaftaran_fields(request, pend):
    text_fields = [
        'nama_lengkap', 'nik', 'jenis_kelamin', 'tempat_lahir', 'kebangsaan',
        'nomor_hp', 'alamat', 'pendidikan_terakhir', 'perusahaan',
        'alamat_perusahaan', 'telepon_perusahaan', 'email_perusahaan', 'jabatan',
    ]
    for field in text_fields:
        if field in request.POST:
            setattr(pend, field, request.POST.get(field, ''))

    if 'tanggal_lahir' in request.POST:
        pend.tanggal_lahir = parse_date(request.POST.get('tanggal_lahir') or '')

    if 'riwayat_pelatihan' in request.POST:
        pend.riwayat_pelatihan = parse_json_field(request.POST.get('riwayat_pelatihan'), [])
    if 'riwayat_kerja' in request.POST:
        pend.riwayat_kerja = parse_json_field(request.POST.get('riwayat_kerja'), [])


def build_program(request, p):
    data = {
        'id': str(p.id_program),
        'title': p.title,
        'description': p.description,
        'cover_image': absolute_url(request, p.cover_image) or '',
        'min_education': p.min_education,
        'min_experience_years': p.min_experience_years,
        'required_docs': p.required_docs,
        'assessment_methods': p.assessment_methods,
        'estimated_cost': p.estimated_cost,
        'price': {
            'member': format_rupiah(p.member_price),
            'nonMember': format_rupiah(p.nonmember_price),
        },
        'raw_member_price': int(p.member_price or 0),
        'raw_nonmember_price': int(p.nonmember_price or 0),
        'is_active': p.is_active,
        'has_applicants': getattr(p, 'has_applicants_annotated', p.registrations.exists()),
    }
    if request.user.is_authenticated:
        data['whatsapp_group_link'] = p.whatsapp_group_link or ''
    return data


def build_pendaftaran(request, pend):
    sert = None
    if hasattr(pend, 'certificate'):
        s = pend.certificate
        sert = {
            'nomor': s.nomor,
            'tanggal_terbit': s.tanggal_terbit.isoformat(),
            'file': absolute_url(request, s.file),
        }
    whatsapp_group_link = ''
    if (
        pend.id_program.whatsapp_group_link
        and (pend.status in ADMIN_PASSED_STATUSES or request.user.is_staff or request.user.is_superuser)
    ):
        whatsapp_group_link = pend.id_program.whatsapp_group_link

    docs = {
        'ktp': absolute_url(request, pend.doc_ktp),
        'ijazah': absolute_url(request, pend.doc_ijazah),
        'foto': absolute_url(request, pend.doc_foto),
        'cv': absolute_url(request, pend.doc_cv),
    }
    for doc in pend.extra_docs or []:
        if doc.get('key') and doc.get('path'):
            docs[doc['key']] = absolute_url(request, doc['path'])

    return {
        'id': str(pend.id_pendaftaran),
        'program': {
            'id': str(pend.id_program.id_program),
            'title': pend.id_program.title,
            'cover_image': absolute_url(request, pend.id_program.cover_image) or '',
            'whatsapp_group_link': whatsapp_group_link,
        },
        'status': pend.status,
        'tanggal_daftar': pend.tanggal_daftar.strftime('%Y-%m-%d'),
        'paid': pend.paid,
        'payment_status': pend.payment_status,
        'transaction_id': pend.transaction_id,
        'payment_url': pend.payment_url,
        'nama': pend.id_user.full_name,
        'email': pend.id_user.email,
        'nama_lengkap': pend.nama_lengkap,
        'nik': pend.nik,
        'jenis_kelamin': pend.jenis_kelamin,
        'tempat_lahir': pend.tempat_lahir,
        'tanggal_lahir': pend.tanggal_lahir.isoformat() if pend.tanggal_lahir else None,
        'kebangsaan': pend.kebangsaan,
        'nomor_hp': pend.nomor_hp,
        'alamat': pend.alamat,
        'pendidikan_terakhir': pend.pendidikan_terakhir,
        'perusahaan': pend.perusahaan,
        'alamat_perusahaan': pend.alamat_perusahaan,
        'telepon_perusahaan': pend.telepon_perusahaan,
        'email_perusahaan': pend.email_perusahaan,
        'jabatan': pend.jabatan,
        'riwayat_pelatihan': pend.riwayat_pelatihan,
        'riwayat_kerja': pend.riwayat_kerja,
        'catatan_admin': pend.catatan_admin,
        'assessment_result_file': absolute_url(request, pend.assessment_result_file),
        'docs': docs,
        'sertifikat': sert,
    }


def is_admin_user(user):
    return is_staff_user(user)


@require_GET
def program_list(request):
    if is_admin_user(request.user):
        programs = Certification.objects.all()
    else:
        programs = Certification.objects.filter(is_active=True)

    programs = programs.annotate(
        has_applicants_annotated=Exists(Registration.objects.filter(id_program=OuterRef('pk')))
    ).only(
        'id_program', 'title', 'description', 'cover_image', 'min_education',
        'min_experience_years', 'required_docs', 'assessment_methods',
        'estimated_cost', 'member_price', 'nonmember_price', 'is_active',
        'whatsapp_group_link', 'created_at'
    ).order_by('-created_at')

    return JsonResponse([build_program(request, p) for p in programs], safe=False)


@require_http_methods(['GET', 'POST', 'DELETE'])
def program_detail(request, id_program):
    try:
        p = Certification.objects.get(id_program=id_program)
    except Certification.DoesNotExist:
        return JsonResponse({'error': 'Program tidak ditemukan'}, status=404)

    if request.method == 'GET':
        if not p.is_active and not is_admin_user(request.user):
            return JsonResponse({'error': 'Program tidak ditemukan'}, status=404)
        return JsonResponse(build_program(request, p))

    denied = staff_required(request)
    if denied:
        return denied

    if request.method == 'POST':
        try:
            cover_file = request.FILES.get('cover_image')
            cover_file = validate_program_cover(cover_file)
            payload = validate_program_payload(request)
            for field, value in payload.items():
                setattr(p, field, value)
            p.save()
            warning = attach_program_cover(p, cover_file)
            response = {'message': 'Program diperbarui'}
            if warning:
                response['warning'] = warning
            return JsonResponse(response)
        except ValueError as exc:
            return JsonResponse({'error': str(exc)}, status=400)
        except RequestDataTooBig:
            return JsonResponse({'error': 'Ukuran file terlalu besar. Maksimal 10 MB.'}, status=400)
        except (OperationalError, ProgrammingError):
            logger.exception('Certification database schema is not ready for program update %s', id_program)
            return JsonResponse({
                'error': 'Database certification belum sinkron. Jalankan migrasi database lalu coba simpan lagi.'
            }, status=500)
        except Exception:
            logger.exception('Failed to update certification program %s', id_program)
            return JsonResponse({'error': 'Gagal menyimpan skema sertifikasi.'}, status=500)

    if request.method == 'DELETE':
        try:
            cover_file = p.cover_image if p.cover_image else None
            with transaction.atomic():
                delete_program_registrations(p)
                delete_program_record(p)
            safe_delete_file_field(cover_file, 'certification program cover')
        except ProtectedError:
            return JsonResponse({
                'error': 'Program belum bisa dihapus karena masih memiliki data terkait.'
            }, status=409)
        except Exception as exc:
            logger.exception('Failed to delete certification program %s', id_program)
            detail = f' Detail teknis: {exc}' if settings.DEBUG else ''
            return JsonResponse({
                'error': f'Gagal menghapus program sertifikasi.{detail}'
            }, status=500)
        return JsonResponse({'message': 'Program dihapus'})

    return JsonResponse({'error': 'Method tidak diizinkan'}, status=405)


@require_POST
def program_create(request):
    denied = staff_required(request)
    if denied:
        return denied

    try:
        cover_file = request.FILES.get('cover_image')
        cover_file = validate_program_cover(cover_file)
        p = Certification.objects.create(**validate_program_payload(request))
        warning = attach_program_cover(p, cover_file)
        response = {'id': str(p.id_program), 'message': 'Program dibuat'}
        if warning:
            response['warning'] = warning
        return JsonResponse(response, status=201)
    except ValueError as exc:
        return JsonResponse({'error': str(exc)}, status=400)
    except RequestDataTooBig:
        return JsonResponse({'error': 'Ukuran file terlalu besar. Maksimal 10 MB.'}, status=400)
    except (OperationalError, ProgrammingError):
        logger.exception('Certification database schema is not ready for program create')
        return JsonResponse({
            'error': 'Database certification belum sinkron. Jalankan migrasi database lalu coba simpan lagi.'
        }, status=500)
    except Exception:
        logger.exception('Failed to create certification program')
        return JsonResponse({'error': 'Gagal menyimpan skema sertifikasi.'}, status=500)


@require_POST
def daftar(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Login terlebih dahulu'}, status=401)

    try:
        program = Certification.objects.get(id_program=request.POST.get('program_id'), is_active=True)
    except Certification.DoesNotExist:
        return JsonResponse({'error': 'Program tidak ditemukan'}, status=404)

    missing = missing_required_fields(request, program=program, require_docs=True)
    if missing:
        return JsonResponse({
            'error': 'Mohon lengkapi data berikut: ' + ', '.join(missing)
        }, status=400)

    pend = Registration(id_user=request.user, id_program=program)
    pend.paid = False
    pend.payment_status = 'pending_payment'
    update_pendaftaran_fields(request, pend)
    
    from django.core.exceptions import ValidationError
    try:
        replace_uploaded_files(request, pend)
    except ValidationError as exc:
        return JsonResponse({'error': exc.message}, status=400)
    pend.save()

    return JsonResponse({
        'message': 'Pendaftaran berhasil dibuat. Lanjutkan ke pembayaran.',
        'id': str(pend.id_pendaftaran),
        'payment_status': pend.payment_status,
    }, status=201)


@require_POST
def payment_initiate(request, id_pendaftaran):
    from payment.views import create_certification_payment_for_registration

    return create_certification_payment_for_registration(request, id_pendaftaran)


@require_POST
def revisi_daftar(request, id_pendaftaran):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Login terlebih dahulu'}, status=401)

    try:
        pend = Registration.objects.get(id_pendaftaran=id_pendaftaran, id_user=request.user)
    except Registration.DoesNotExist:
        return JsonResponse({'error': 'Pendaftaran tidak ditemukan'}, status=404)

    if pend.status != 'revisi':
        return JsonResponse({'error': 'Pendaftaran tidak dalam status revisi'}, status=400)

    missing = missing_required_fields(request, existing=pend, require_docs=False)
    if missing:
        return JsonResponse({
            'error': 'Mohon lengkapi data berikut: ' + ', '.join(missing)
        }, status=400)

    update_pendaftaran_fields(request, pend)
    remove_uploaded_docs(request, pend)
    from django.core.exceptions import ValidationError
    try:
        replace_uploaded_files(request, pend)
    except ValidationError as exc:
        return JsonResponse({'error': exc.message}, status=400)
    pend.status = 'menunggu'
    pend.catatan_admin = ''
    pend.save()

    return JsonResponse({'id': str(pend.id_pendaftaran), 'message': 'Revisi berhasil disubmit'})


@require_GET
def my_pendaftaran(request):
    if not request.user.is_authenticated:
        return JsonResponse({'error': 'Login terlebih dahulu'}, status=401)

    qs = Registration.objects.filter(id_user=request.user).select_related(
        'id_program'
    ).prefetch_related('certificate').order_by('-tanggal_daftar')

    return JsonResponse([build_pendaftaran(request, p) for p in qs], safe=False)


@require_GET
def admin_pendaftaran_list(request):
    denied = staff_required(request)
    if denied:
        return denied

    qs = Registration.objects.select_related('id_user', 'id_program').prefetch_related(
        'certificate'
    ).order_by('-tanggal_daftar')

    status = request.GET.get('status')
    program = request.GET.get('program')
    if status:
        qs = qs.filter(status=status)
    if program:
        qs = qs.filter(id_program__id_program=program)

    return JsonResponse([build_pendaftaran(request, p) for p in qs], safe=False)


@require_http_methods(['GET', 'POST', 'DELETE'])
def admin_pendaftaran_detail(request, id_pendaftaran):
    denied = staff_required(request)
    if denied:
        return denied

    try:
        pend = Registration.objects.select_related('id_user', 'id_program').prefetch_related(
            'certificate'
        ).get(id_pendaftaran=id_pendaftaran)
    except Registration.DoesNotExist:
        return JsonResponse({'error': 'Pendaftaran tidak ditemukan'}, status=404)

    if request.method == 'GET':
        return JsonResponse(build_pendaftaran(request, pend))

    if request.method == 'DELETE':
        delete_pendaftaran(pend)
        return JsonResponse({'message': 'Pendaftaran dihapus'})

    if request.method == 'POST':
        data = parse_body(request)
        action = data.get('action')

        if action == 'approve':
            pend.status = 'lulus_admin'
            pend.catatan_admin = data.get('catatan_admin') or ADMIN_PASSED_NOTE
            pend.save()
            return JsonResponse({'message': 'Pendaftaran lulus administrasi'})

        if action == 'kembalikan':
            pend.status = 'revisi'
            pend.catatan_admin = data.get('catatan_admin', '')
            pend.save()
            return JsonResponse({'message': 'Pendaftaran dikembalikan untuk revisi'})

        if action == 'hasil':
            hasil_admin = data.get('hasil_admin')
            if hasil_admin not in ('kompeten', 'belum_kompeten'):
                return JsonResponse({'error': 'Hasil asesmen tidak valid'}, status=400)
            pend.status = hasil_admin
            pend.catatan_admin = data.get('catatan_admin') or (
                'Selamat, Anda dinyatakan kompeten. Admin akan mengunggah sertifikat Anda.'
                if hasil_admin == 'kompeten'
                else NOT_COMPETENT_NOTE
            )
            if request.FILES.get('assessment_result_file'):
                if pend.assessment_result_file:
                    safe_delete_file_field(pend.assessment_result_file, 'assessment result')
                from django.core.exceptions import ValidationError
                from config.file_compression import compress_and_validate_file
                try:
                    pend.assessment_result_file = compress_and_validate_file(request.FILES['assessment_result_file'])
                except ValidationError as exc:
                    return JsonResponse({'error': exc.message}, status=400)
            pend.save()
            return JsonResponse({'message': 'Hasil asesmen disimpan', 'status': pend.status})

        if action == 'delete':
            delete_pendaftaran(pend)
            return JsonResponse({'message': 'Pendaftaran dihapus'})

        return JsonResponse({'error': 'Action tidak dikenali'}, status=400)

    return JsonResponse({'error': 'Method tidak diizinkan'}, status=405)


@require_GET
def admin_sertifikat(request):
    denied = staff_required(request)
    if denied:
        return denied

    q = request.GET.get('q', '')
    qs = Certificate.objects.select_related(
        'id_pendaftaran__id_user', 'id_pendaftaran__id_program'
    ).only(
        'id_sertifikat', 'nomor', 'tanggal_terbit', 'file',
        'id_pendaftaran__id_user__full_name', 'id_pendaftaran__id_user__email',
        'id_pendaftaran__id_program__title'
    ).order_by('-tanggal_terbit')
    if q:
        qs = qs.filter(nomor__icontains=q) | qs.filter(
            id_pendaftaran__id_user__full_name__icontains=q
        )
    data = [
        {
            'id': str(s.id_sertifikat),
            'nomor': s.nomor,
            'nama_pemegang': s.id_pendaftaran.id_user.full_name,
            'email': s.id_pendaftaran.id_user.email,
            'program': s.id_pendaftaran.id_program.title,
            'tanggal_terbit': s.tanggal_terbit.isoformat(),
            'status': 'Selesai',
            'file': absolute_url(request, s.file),
        }
        for s in qs
    ]
    return JsonResponse(data, safe=False)


@require_POST
def admin_sertifikat_create(request, id_pendaftaran):
    denied = staff_required(request)
    if denied:
        return denied

    try:
        pend = Registration.objects.get(id_pendaftaran=id_pendaftaran, status__in=['kompeten', 'selesai'])
    except Registration.DoesNotExist:
        return JsonResponse({'error': 'Pendaftaran tidak ditemukan atau belum kompeten'}, status=404)

    nomor = request.POST.get('nomor', '').strip()
    tanggal_terbit_raw = request.POST.get('tanggal_terbit')
    if not nomor:
        return JsonResponse({'error': 'Nomor sertifikat wajib diisi'}, status=400)
    if not request.FILES.get('file') and not hasattr(pend, 'certificate'):
        return JsonResponse({'error': 'File sertifikat wajib diunggah'}, status=400)

    tanggal_terbit = parse_date(tanggal_terbit_raw) if tanggal_terbit_raw else date.today()
    sert, created = Certificate.objects.get_or_create(
        id_pendaftaran=pend,
        defaults={'nomor': nomor, 'tanggal_terbit': tanggal_terbit}
    )

    if not created:
        sert.nomor = nomor
        sert.tanggal_terbit = tanggal_terbit

    if request.FILES.get('file'):
        if sert.file:
            sert.file.delete(save=False)
        from django.core.exceptions import ValidationError
        from config.file_compression import compress_and_validate_file
        try:
            sert.file = compress_and_validate_file(request.FILES['file'])
        except ValidationError as exc:
            return JsonResponse({'error': exc.message}, status=400)

    sert.save()
    pend.status = 'selesai'
    pend.catatan_admin = 'Sertifikat sudah diterbitkan. Proses sertifikasi selesai.'
    pend.save(update_fields=['status', 'catatan_admin'])

    return JsonResponse({
        'message': 'Sertifikat berhasil disimpan',
        'nomor': sert.nomor,
        'tanggal_terbit': sert.tanggal_terbit.isoformat(),
    })


@require_GET
def verifikasi_sertifikat(request, nomor):
    try:
        s = Certificate.objects.select_related(
            'id_pendaftaran__id_user', 'id_pendaftaran__id_program'
        ).get(nomor=nomor)
        return JsonResponse({
            'valid': True,
            'nama_pemegang': s.id_pendaftaran.id_user.full_name,
            'program': s.id_pendaftaran.id_program.title,
            'nomor': s.nomor,
            'tanggal_terbit': s.tanggal_terbit.isoformat(),
            'status': 'Selesai',
        })
    except Certificate.DoesNotExist:
        return JsonResponse({'valid': False, 'status': 'Tidak Ditemukan'}, status=404)

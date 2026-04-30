import json
from decimal import Decimal, InvalidOperation

from django.http import HttpResponse, JsonResponse
from django.utils import timezone
from django.views.decorators.http import require_GET, require_POST

from .models import Akun, CALCULATED_ACCOUNT_CODES, JurnalTransaksi, Pendapatan, Pengeluaran
from .reporting import ReportTemplateError, build_annual_report, parse_date


def parse_request_data(request):
    if request.content_type and 'application/json' in request.content_type:
        try:
            return json.loads(request.body.decode('utf-8') or '{}')
        except json.JSONDecodeError:
            return {}
    return request.POST.dict()


def require_admin(request):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Anda harus login terlebih dahulu.'}, status=401)
    if not request.user.is_staff:
        return JsonResponse({'message': 'Akses admin diperlukan.'}, status=403)
    return None


def parse_decimal(value, default='0'):
    try:
        return Decimal(str(value if value not in (None, '') else default))
    except InvalidOperation:
        raise ValueError('Nominal tidak valid.')


def account_payload(account):
    return {
        'id': str(account.id_akun),
        'code': account.kode_akun,
        'name': account.nama_akun,
        'accountCategory': account.kategori_akun,
        'taxCategory': account.kategori_pajak,
        'isCalculated': account.kode_akun in CALCULATED_ACCOUNT_CODES,
    }


@require_GET
def accounts_view(request):
    forbidden = require_admin(request)
    if forbidden:
        return forbidden
    accounts = Akun.objects.only('id_akun', 'kode_akun', 'nama_akun', 'kategori_akun', 'kategori_pajak')
    return JsonResponse({'accounts': [account_payload(account) for account in accounts]})


@require_POST
def manual_journal_view(request):
    forbidden = require_admin(request)
    if forbidden:
        return forbidden
    data = parse_request_data(request)
    try:
        account = Akun.objects.get(kode_akun=data.get('accountCode'))
        amount = parse_decimal(data.get('amount'))
        transaction_date = parse_date(data.get('transactionDate') or timezone.localdate().isoformat())
    except (Akun.DoesNotExist, ValueError) as exc:
        return JsonResponse({'message': str(exc) or 'Akun tidak ditemukan.'}, status=400)

    if account.kode_akun in CALCULATED_ACCOUNT_CODES:
        return JsonResponse({'message': 'Akun ini dihitung otomatis dari akun lain dan tidak boleh diinput manual.'}, status=400)

    if account.kategori_akun not in {
        Akun.KategoriAkun.ASET,
        Akun.KategoriAkun.LIABILITAS,
        Akun.KategoriAkun.EKUITAS,
    }:
        return JsonResponse({'message': 'Penyesuaian saldo hanya untuk akun aset, liabilitas, atau ekuitas.'}, status=400)

    journal = JurnalTransaksi.objects.create(
        tanggal_transaksi=transaction_date,
        jenis_transaksi=JurnalTransaksi.JenisTransaksi.PENYESUAIAN,
        id_akun=account,
        nominal=amount,
        keterangan=data.get('description', ''),
        metode_pembayaran=JurnalTransaksi.MetodePembayaran.MANUAL,
        status_pembayaran=JurnalTransaksi.StatusPembayaran.PAID,
        paid_at=timezone.now(),
    )
    return JsonResponse({'message': 'Penyesuaian saldo berhasil dicatat.', 'journalId': str(journal.id_jurnal)}, status=201)


@require_POST
def manual_income_view(request):
    forbidden = require_admin(request)
    if forbidden:
        return forbidden
    data = parse_request_data(request)
    income_type = data.get('incomeType') or Pendapatan.JenisPendapatan.LAIN_LAIN
    if income_type not in {Pendapatan.JenisPendapatan.SPONSORSHIP, Pendapatan.JenisPendapatan.LAIN_LAIN}:
        return JsonResponse(
            {'message': 'Pendapatan membership dan event harus dibuat otomatis dari pembayaran, bukan input manual.'},
            status=400,
        )
    try:
        account = Akun.objects.get(kode_akun=data.get('accountCode') or '4199')
        amount = parse_decimal(data.get('amount'))
        transaction_date = parse_date(data.get('transactionDate') or timezone.localdate().isoformat())
    except (Akun.DoesNotExist, ValueError) as exc:
        return JsonResponse({'message': str(exc) or 'Akun pendapatan tidak ditemukan.'}, status=400)

    if account.kode_akun in CALCULATED_ACCOUNT_CODES:
        return JsonResponse({'message': 'Akun ini dihitung otomatis dari akun lain dan tidak boleh diinput manual.'}, status=400)

    journal = JurnalTransaksi.objects.create(
        tanggal_transaksi=transaction_date,
        jenis_transaksi=(
            JurnalTransaksi.JenisTransaksi.SPONSORSHIP
            if income_type == Pendapatan.JenisPendapatan.SPONSORSHIP
            else JurnalTransaksi.JenisTransaksi.PENDAPATAN_MANUAL
        ),
        id_akun=account,
        nominal=amount,
        keterangan=data.get('description', ''),
        metode_pembayaran=data.get('paymentMethod') or JurnalTransaksi.MetodePembayaran.MANUAL,
        status_pembayaran=JurnalTransaksi.StatusPembayaran.PAID,
        paid_at=timezone.now(),
    )
    income = Pendapatan.objects.create(
        id_jurnal=journal,
        jenis_pendapatan=income_type,
        kategori_pajak=data.get('taxCategory') or account.kategori_pajak,
    )
    return JsonResponse({'message': 'Pendapatan berhasil dicatat.', 'incomeId': str(income.id_pendapatan)}, status=201)


@require_POST
def manual_expense_view(request):
    forbidden = require_admin(request)
    if forbidden:
        return forbidden
    data = parse_request_data(request)
    try:
        account = Akun.objects.get(kode_akun=data.get('accountCode') or '5399')
        amount = parse_decimal(data.get('amount'))
        transaction_date = parse_date(data.get('transactionDate') or timezone.localdate().isoformat())
    except (Akun.DoesNotExist, ValueError) as exc:
        return JsonResponse({'message': str(exc) or 'Akun pengeluaran tidak ditemukan.'}, status=400)

    if account.kode_akun in CALCULATED_ACCOUNT_CODES:
        return JsonResponse({'message': 'Akun ini dihitung otomatis dari akun lain dan tidak boleh diinput manual.'}, status=400)

    journal = JurnalTransaksi.objects.create(
        tanggal_transaksi=transaction_date,
        jenis_transaksi=JurnalTransaksi.JenisTransaksi.PENGELUARAN_MANUAL,
        id_akun=account,
        nominal=amount,
        keterangan=data.get('description', ''),
        metode_pembayaran=data.get('paymentMethod') or JurnalTransaksi.MetodePembayaran.MANUAL,
        status_pembayaran=JurnalTransaksi.StatusPembayaran.PAID,
        paid_at=timezone.now(),
    )
    expense = Pengeluaran.objects.create(
        id_jurnal=journal,
        jenis_pengeluaran=data.get('expenseType') or 'Pengeluaran Lainnya',
        vendor=data.get('vendor', ''),
        bukti_transaksi=data.get('proof', ''),
        catatan=data.get('note', ''),
    )
    return JsonResponse({'message': 'Pengeluaran berhasil dicatat.', 'expenseId': str(expense.id_pengeluaran)}, status=201)


@require_POST
def annual_report_view(request):
    forbidden = require_admin(request)
    if forbidden:
        return forbidden
    data = parse_request_data(request)
    if not data.get('npwp') or not data.get('entityName'):
        return JsonResponse({'message': 'NPWP dan nama badan wajib diisi.'}, status=400)
    try:
        filename, content = build_annual_report(data)
    except (ValueError, ReportTemplateError) as exc:
        return JsonResponse({'message': str(exc)}, status=400)

    response = HttpResponse(
        content,
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )
    response['Content-Disposition'] = f'attachment; filename="{filename}"'
    return response

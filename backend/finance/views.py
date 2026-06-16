import json
import os
from datetime import date
from decimal import Decimal, InvalidOperation

from django.core.files.storage import default_storage
from django.conf import settings
from django.http import FileResponse, JsonResponse
from django.utils import timezone
from django.utils.dateparse import parse_date
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .exports import build_coretax_workbook, export_filename
from .models import FinancialAccount, FinancialAttachment, FinancialTransaction
from .serializers import serialize_account, serialize_attachment, serialize_money_map, serialize_transaction
from .services import (
    SUBCATEGORIES_BY_ACCOUNT,
    build_dashboard,
    build_financial_position_report,
    build_profit_loss_report,
    ensure_default_accounts,
    filter_transactions,
    sync_successful_payments,
    transaction_type_for_account,
)


MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024
ALLOWED_ATTACHMENT_EXTENSIONS = {
    '.jpg',
    '.jpeg',
    '.png',
    '.webp',
    '.pdf',
    '.xlsx',
    '.xls',
    '.doc',
    '.docx',
}


def is_admin_user(user):
    if not user or not user.is_authenticated:
        return False
    return user.is_staff or user.is_superuser


def admin_required(request):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Anda harus login terlebih dahulu.'}, status=401)
    if not is_admin_user(request.user):
        return JsonResponse({'message': 'Anda tidak memiliki akses ke fitur finance.'}, status=403)
    return None


def parse_request_data(request):
    if request.content_type and 'application/json' in request.content_type:
        try:
            return json.loads(request.body.decode('utf-8') or '{}')
        except json.JSONDecodeError:
            return {}
    return request.POST.dict()


def parse_period(request):
    today = timezone.localdate()
    start_date = parse_date(request.GET.get('start_date') or '') or date(today.year, 1, 1)
    end_date = parse_date(request.GET.get('end_date') or '') or today
    if start_date > end_date:
        raise ValueError('Tanggal mulai tidak boleh lebih besar dari tanggal akhir.')
    return start_date, end_date


def validation_error(message, field=None):
    errors = {field: [message]} if field else {}
    return JsonResponse({'message': message, 'errors': errors}, status=400)


def parse_amount(value):
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, TypeError):
        raise ValueError('Nominal harus berupa angka.')
    if amount <= 0:
        raise ValueError('Nominal harus lebih dari 0.')
    return amount


def get_account_from_payload(payload):
    account_code = str(payload.get('account_code') or payload.get('accountCode') or '').strip()
    if not account_code:
        raise ValueError('Kode akun wajib diisi.')
    ensure_default_accounts()
    try:
        return FinancialAccount.objects.get(code=account_code, is_active=True)
    except FinancialAccount.DoesNotExist as exc:
        raise ValueError('Kode akun tidak ditemukan.') from exc


def apply_transaction_payload(transaction, payload, allow_amount=True, allow_source=False):
    account = get_account_from_payload(payload)
    if account.account_type == FinancialAccount.AccountType.EQUITY:
        raise ValueError('Akun ekuitas dihitung otomatis dan tidak dapat diinput manual.')
    transaction.account = account
    transaction.transaction_type = payload.get('transaction_type') or payload.get('transactionType') or transaction_type_for_account(account)
    transaction.subcategory = str(payload.get('subcategory') or '').strip()
    transaction.description = str(payload.get('description') or '').strip()
    date_value = parse_date(str(payload.get('transaction_date') or payload.get('transactionDate') or ''))
    if not date_value:
        raise ValueError('Tanggal transaksi wajib diisi.')
    transaction.transaction_date = date_value
    if not transaction.subcategory:
        raise ValueError('Subkategori wajib diisi.')
    if transaction.transaction_type not in FinancialTransaction.TransactionType.values:
        raise ValueError('Jenis transaksi tidak valid.')
    if allow_amount:
        transaction.amount = parse_amount(payload.get('amount'))
    if allow_source:
        transaction.source = payload.get('source') or FinancialTransaction.Source.MANUAL


@require_GET
def accounts_view(request):
    denied = admin_required(request)
    if denied:
        return denied
    ensure_default_accounts()
    accounts = FinancialAccount.objects.filter(is_active=True)
    return JsonResponse({
        'accounts': [serialize_account(account) for account in accounts],
        'subcategoriesByAccount': SUBCATEGORIES_BY_ACCOUNT,
    })


@require_POST
def sync_view(request):
    denied = admin_required(request)
    if denied:
        return denied
    ensure_default_accounts()
    sync_successful_payments()
    return JsonResponse({'message': 'Data pembayaran berhasil disinkronkan ke finance.'})


@require_GET
def dashboard_view(request):
    denied = admin_required(request)
    if denied:
        return denied
    try:
        start_date, end_date = parse_period(request)
    except ValueError as exc:
        return validation_error(str(exc))
    return JsonResponse({
        'period': {'startDate': start_date.isoformat(), 'endDate': end_date.isoformat()},
        'summary': serialize_money_map(build_dashboard(start_date, end_date)),
    })


@require_http_methods(['GET', 'POST'])
def transactions_view(request):
    denied = admin_required(request)
    if denied:
        return denied

    if request.method == 'GET':
        try:
            start_date, end_date = parse_period(request)
        except ValueError as exc:
            return validation_error(str(exc))
        qs = filter_transactions(start_date, end_date)
        source = request.GET.get('source')
        transaction_type = request.GET.get('transaction_type')
        account_code = request.GET.get('account_code')
        if source:
            qs = qs.filter(source=source)
        if transaction_type:
            qs = qs.filter(transaction_type=transaction_type)
        if account_code:
            qs = qs.filter(account__code=account_code)
        return JsonResponse({'transactions': [serialize_transaction(item) for item in qs[:500]]})

    payload = parse_request_data(request)
    transaction = FinancialTransaction(
        source=FinancialTransaction.Source.MANUAL,
        is_auto_generated=False,
        created_by=request.user,
    )
    try:
        apply_transaction_payload(transaction, payload, allow_amount=True, allow_source=False)
    except ValueError as exc:
        return validation_error(str(exc))
    transaction.save()
    return JsonResponse({'message': 'Transaksi manual berhasil disimpan.', 'transaction': serialize_transaction(transaction)}, status=201)


@require_http_methods(['GET', 'PATCH', 'DELETE'])
def transaction_detail_view(request, transaction_id):
    denied = admin_required(request)
    if denied:
        return denied
    try:
        transaction = FinancialTransaction.objects.select_related('account', 'created_by').prefetch_related('attachments').get(id=transaction_id)
    except FinancialTransaction.DoesNotExist:
        return JsonResponse({'message': 'Transaksi tidak ditemukan.'}, status=404)

    if request.method == 'GET':
        return JsonResponse({'transaction': serialize_transaction(transaction)})

    if request.method == 'DELETE':
        if transaction.is_auto_generated:
            return JsonResponse({'message': 'Transaksi otomatis tidak dapat dihapus manual.'}, status=403)
        transaction.delete()
        return JsonResponse({'message': 'Transaksi berhasil dihapus.'})

    payload = parse_request_data(request)
    try:
        apply_transaction_payload(
            transaction,
            payload,
            allow_amount=not transaction.is_auto_generated,
            allow_source=False,
        )
    except ValueError as exc:
        return validation_error(str(exc))
    transaction.save()
    return JsonResponse({'message': 'Transaksi berhasil diperbarui.', 'transaction': serialize_transaction(transaction)})


@require_POST
def attachment_view(request, transaction_id):
    denied = admin_required(request)
    if denied:
        return denied
    try:
        transaction = FinancialTransaction.objects.get(id=transaction_id)
    except FinancialTransaction.DoesNotExist:
        return JsonResponse({'message': 'Transaksi tidak ditemukan.'}, status=404)
    if transaction.is_auto_generated:
        return JsonResponse({'message': 'Bukti transaksi hanya dapat diunggah untuk transaksi manual.'}, status=403)

    uploaded_file = request.FILES.get('file')
    if not uploaded_file:
        return validation_error('File bukti transaksi wajib diunggah.', 'file')

    from django.core.exceptions import ValidationError
    from config.file_compression import compress_and_validate_file
    try:
        uploaded_file = compress_and_validate_file(uploaded_file)
    except ValidationError as exc:
        return validation_error(exc.message, 'file')

    extension = os.path.splitext(uploaded_file.name)[1].lower()
    if extension not in ALLOWED_ATTACHMENT_EXTENSIONS:
        return validation_error('Format file bukti transaksi tidak didukung.', 'file')

    safe_name = os.path.basename(uploaded_file.name)
    path = default_storage.save(f'finance/attachments/{transaction.id}/{safe_name}', uploaded_file)
    try:
        file_url = default_storage.url(path)
    except Exception:
        file_url = ''
    attachment = transaction.attachments.create(
        file_path=path,
        file_url=file_url,
        original_name=uploaded_file.name,
        uploaded_by=request.user,
    )
    return JsonResponse({'message': 'Bukti transaksi berhasil diunggah.', 'attachment': serialize_attachment(attachment)}, status=201)


@require_http_methods(['DELETE'])
def attachment_detail_view(request, transaction_id, attachment_id):
    denied = admin_required(request)
    if denied:
        return denied
    try:
        attachment = FinancialAttachment.objects.select_related('transaction').get(
            id=attachment_id,
            transaction_id=transaction_id,
        )
    except FinancialAttachment.DoesNotExist:
        return JsonResponse({'message': 'Bukti transaksi tidak ditemukan.'}, status=404)
    if attachment.transaction.is_auto_generated:
        return JsonResponse({'message': 'Bukti transaksi otomatis tidak dapat dihapus manual.'}, status=403)

    file_path = attachment.file_path
    attachment.delete()
    if file_path:
        try:
            default_storage.delete(file_path)
        except Exception:
            pass
    return JsonResponse({'message': 'Bukti transaksi berhasil dihapus.'})


@require_GET
def profit_loss_view(request):
    denied = admin_required(request)
    if denied:
        return denied
    try:
        start_date, end_date = parse_period(request)
    except ValueError as exc:
        return validation_error(str(exc))
    return JsonResponse({'report': serialize_money_map(build_profit_loss_report(start_date, end_date))})


@require_GET
def financial_position_view(request):
    denied = admin_required(request)
    if denied:
        return denied
    try:
        start_date, end_date = parse_period(request)
    except ValueError as exc:
        return validation_error(str(exc))
    return JsonResponse({'report': serialize_money_map(build_financial_position_report(end_date, start_date=start_date))})


from users.permissions import role_required


@require_GET
@role_required(['Financial Admin'])
def export_view(request):
    try:
        start_date, end_date = parse_period(request)
        stream = build_coretax_workbook(start_date, end_date)
    except ValueError as exc:
        return validation_error(str(exc))
    except RuntimeError as exc:
        return JsonResponse({'message': str(exc)}, status=500)

    filename = export_filename(start_date, end_date)
    return FileResponse(
        stream,
        as_attachment=True,
        filename=filename,
        content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    )

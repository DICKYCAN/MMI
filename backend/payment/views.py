import hashlib
import json
import uuid
import logging

from calendar import monthrange
from typing import Any

from django.http import JsonResponse
from django.conf import settings
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST, require_GET

import midtransclient

from membership.models import MembershipPlan, Membership
from event.models import Event, Registration
from .models import Payment

logger = logging.getLogger(__name__)

# Lazy-init to avoid import-time env reads before dotenv loads
_snap = None
SUCCESSFUL_PAYMENT_STATUSES = (
    Payment.Status.CAPTURE,
    Payment.Status.SETTLEMENT,
)


def _get_snap():
    global _snap
    if _snap is None:
        server_key = settings.MIDTRANS_SERVER_KEY
        client_key = settings.MIDTRANS_CLIENT_KEY
        logger.info('Initializing Midtrans Snap (server_key=%s...)', server_key[:12] if server_key else 'EMPTY')
        _snap = midtransclient.Snap(
            is_production=settings.MIDTRANS_IS_PRODUCTION,
            server_key=server_key,
            client_key=client_key,
        )
    return _snap


def _get_core_api():
    return midtransclient.CoreApi(
        is_production=settings.MIDTRANS_IS_PRODUCTION,
        server_key=settings.MIDTRANS_SERVER_KEY,
        client_key=settings.MIDTRANS_CLIENT_KEY,
    )


def _frontend_callback_url(path: str) -> str:
    return f"{settings.FRONTEND_BASE_URL.rstrip('/')}{path}"


def _generate_order_id(prefix: str) -> str:
    """Generate a short, unique order ID for Midtrans (max 50 chars)."""
    short = uuid.uuid4().hex[:12].upper()
    return f"{prefix}-{short}"


def _add_months(value, months: int):
    if months <= 0:
        return value

    total_months = (value.month - 1) + months
    year = value.year + (total_months // 12)
    month = (total_months % 12) + 1
    day = min(value.day, monthrange(year, month)[1])
    return value.replace(year=year, month=month, day=day)


def _normalize_transaction_status(transaction_status: str) -> str:
    if transaction_status == Payment.Status.EXPIRE:
        return Payment.Status.CANCEL
    return transaction_status


def _is_successful_transaction(transaction_status: str, fraud_status: str = '') -> bool:
    return (
        transaction_status == Payment.Status.CAPTURE and fraud_status == 'accept'
    ) or transaction_status == Payment.Status.SETTLEMENT


def _fetch_midtrans_status(order_id: str) -> dict[str, Any]:
    core = _get_core_api()
    return core.transactions.status(order_id)


def _payment_queryset():
    return Payment.objects.select_related(
        'id_membership',
        'id_membership__id_plan',
        'id_registration',
        'id_registration__id_event',
        'id_certification_registration',
        'id_certification_registration__id_program',
    )


def _pending_payments_for_user(user):
    return _payment_queryset().filter(
        id_user=user,
        transaction_status=Payment.Status.PENDING,
    )


def _cancel_pending_payment_locally(payment: Payment):
    if payment.transaction_status != Payment.Status.PENDING:
        return

    payment.transaction_status = Payment.Status.CANCEL
    payment.save(update_fields=['transaction_status', 'updated_at'])
    _cancel_payment(payment)


def _deduplicate_pending_payments_for_user(user):
    membership_pending_kept = False
    event_pending_kept: set[int] = set()
    certification_pending_kept: set[str] = set()

    for payment in _pending_payments_for_user(user).order_by('-created_at'):
        if payment.payment_category == Payment.PaymentType.MEMBERSHIP:
            if membership_pending_kept:
                _cancel_pending_payment_locally(payment)
                continue
            membership_pending_kept = True
            continue

        if payment.payment_category == Payment.PaymentType.EVENT:
            event_id = payment.id_registration.id_event_id if payment.id_registration_id else None
            if event_id is None:
                _cancel_pending_payment_locally(payment)
                continue

            if event_id in event_pending_kept:
                _cancel_pending_payment_locally(payment)
                continue

            event_pending_kept.add(event_id)
            continue

        if payment.payment_category == Payment.PaymentType.CERTIFICATION:
            registration_id = str(payment.id_certification_registration_id or '')
            if not registration_id:
                _cancel_pending_payment_locally(payment)
                continue

            if registration_id in certification_pending_kept:
                _cancel_pending_payment_locally(payment)
                continue

            certification_pending_kept.add(registration_id)
            continue


def _find_reusable_pending_membership_payment(user, plan: MembershipPlan):
    return _pending_payments_for_user(user).filter(
        payment_category=Payment.PaymentType.MEMBERSHIP,
        id_membership__id_plan=plan,
    ).order_by('-created_at').first()


def _find_reusable_pending_event_payment(user, event: Event):
    return _pending_payments_for_user(user).filter(
        payment_category=Payment.PaymentType.EVENT,
        id_registration__id_event=event,
    ).order_by('-created_at').first()


def _find_reusable_pending_certification_payment(user, registration):
    return _pending_payments_for_user(user).filter(
        payment_category=Payment.PaymentType.CERTIFICATION,
        id_certification_registration=registration,
    ).order_by('-created_at').first()


def _cancel_other_pending_membership_payments(user, exclude_payment_id=None):
    pending_payments = _pending_payments_for_user(user).filter(
        payment_category=Payment.PaymentType.MEMBERSHIP,
    )
    if exclude_payment_id:
        pending_payments = pending_payments.exclude(id_payment=exclude_payment_id)

    for payment in pending_payments:
        _cancel_pending_payment_locally(payment)


def _cancel_other_pending_event_payments(user, event: Event, exclude_payment_id=None):
    pending_payments = _pending_payments_for_user(user).filter(
        payment_category=Payment.PaymentType.EVENT,
        id_registration__id_event=event,
    )
    if exclude_payment_id:
        pending_payments = pending_payments.exclude(id_payment=exclude_payment_id)

    for payment in pending_payments:
        _cancel_pending_payment_locally(payment)


def _cancel_other_pending_certification_payments(user, registration, exclude_payment_id=None):
    pending_payments = _pending_payments_for_user(user).filter(
        payment_category=Payment.PaymentType.CERTIFICATION,
        id_certification_registration=registration,
    )
    if exclude_payment_id:
        pending_payments = pending_payments.exclude(id_payment=exclude_payment_id)

    for payment in pending_payments:
        _cancel_pending_payment_locally(payment)


def _has_newer_successful_equivalent_payment(payment: Payment) -> bool:
    successful_payments = Payment.objects.filter(
        id_user=payment.id_user,
        transaction_status__in=SUCCESSFUL_PAYMENT_STATUSES,
        created_at__gt=payment.created_at,
    ).exclude(id_payment=payment.id_payment)

    if payment.payment_category == Payment.PaymentType.MEMBERSHIP:
        return successful_payments.filter(
            payment_category=Payment.PaymentType.MEMBERSHIP,
        ).exists()

    if payment.payment_category == Payment.PaymentType.EVENT and payment.id_registration_id:
        return successful_payments.filter(
            payment_category=Payment.PaymentType.EVENT,
            id_registration__id_event_id=payment.id_registration.id_event_id,
        ).exists()

    if payment.payment_category == Payment.PaymentType.CERTIFICATION and payment.id_certification_registration_id:
        return successful_payments.filter(
            payment_category=Payment.PaymentType.CERTIFICATION,
            id_certification_registration_id=payment.id_certification_registration_id,
        ).exists()

    return False


def _cleanup_superseded_pending_payments(payment: Payment):
    if payment.payment_category == Payment.PaymentType.MEMBERSHIP:
        _cancel_other_pending_membership_payments(
            payment.id_user,
            exclude_payment_id=payment.id_payment,
        )
        return

    if payment.payment_category == Payment.PaymentType.EVENT and payment.id_registration_id:
        _cancel_other_pending_event_payments(
            payment.id_user,
            payment.id_registration.id_event,
            exclude_payment_id=payment.id_payment,
        )
        return

    if payment.payment_category == Payment.PaymentType.CERTIFICATION and payment.id_certification_registration_id:
        _cancel_other_pending_certification_payments(
            payment.id_user,
            payment.id_certification_registration,
            exclude_payment_id=payment.id_payment,
        )


def _update_payment_from_midtrans_response(payment: Payment, status_response: dict[str, Any]):
    raw_status = status_response.get('transaction_status', '') or payment.transaction_status
    fraud_status = status_response.get('fraud_status', '')
    payment_type = status_response.get('payment_type', '')
    normalized_status = _normalize_transaction_status(raw_status)

    update_fields = []

    transaction_id = status_response.get('transaction_id', '')
    if transaction_id and payment.midtrans_transaction_id != transaction_id:
        payment.midtrans_transaction_id = transaction_id
        update_fields.append('midtrans_transaction_id')

    if payment.payment_method != payment_type:
        payment.payment_method = payment_type
        update_fields.append('payment_method')

    if payment.transaction_status != normalized_status:
        payment.transaction_status = normalized_status
        update_fields.append('transaction_status')

    # Dynamically sync the actual gross_amount processed by Midtrans
    response_gross = status_response.get('gross_amount')
    if response_gross:
        try:
            actual_amount = int(float(str(response_gross)))
            if payment.gross_amount != actual_amount:
                payment.gross_amount = actual_amount
                update_fields.append('gross_amount')
        except ValueError:
            pass

    if update_fields:
        update_fields.append('updated_at')
        payment.save(update_fields=update_fields)

    if _is_successful_transaction(raw_status, fraud_status):
        _activate_payment(payment)
    elif normalized_status in (Payment.Status.CANCEL, Payment.Status.DENY):
        _cancel_payment(payment)

    return normalized_status


def sync_payment_with_midtrans(payment: Payment):
    status_response = _fetch_midtrans_status(payment.order_id)
    return _update_payment_from_midtrans_response(payment, status_response)


def sync_pending_payments_for_user(user, limit: int = 10):
    pending_payments = _pending_payments_for_user(user).order_by('-created_at')[:limit]

    for payment in pending_payments:
        try:
            sync_payment_with_midtrans(payment)
        except Exception as exc:
            exc_str = str(exc).lower()
            if "404" in exc_str or "doesn't exist" in exc_str or "not found" in exc_str:
                # Midtrans returns 404 for Snap transactions that haven't had a payment method selected yet.
                # Only cancel if it's older than 1 hour (the custom expiration).
                if timezone.now() - payment.created_at > timezone.timedelta(hours=1):
                    logger.info('Canceling expired unselected Snap payment %s', payment.order_id)
                    _cancel_pending_payment_locally(payment)
            else:
                logger.warning('Failed to sync pending payment %s: %s', payment.order_id, exc)

    _deduplicate_pending_payments_for_user(user)


# ──────────────────────────────────────────────
# 1) CREATE TRANSACTION — Membership
# ──────────────────────────────────────────────
@require_POST
def create_membership_payment(request):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu'}, status=401)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'message': 'Invalid JSON'}, status=400)

    plan_id = body.get('plan_id')
    if not plan_id:
        return JsonResponse({'message': 'plan_id is required'}, status=400)

    try:
        plan = MembershipPlan.objects.only('id_plan', 'plan_name', 'price', 'duration_days').get(id_plan=plan_id)
    except MembershipPlan.DoesNotExist:
        return JsonResponse({'message': 'Plan tidak ditemukan'}, status=404)

    if plan.price <= 0:
        return JsonResponse({'message': 'Harga plan tidak valid (harus lebih dari 0)'}, status=400)

    sync_pending_payments_for_user(request.user, limit=20)

    reusable_payment = _find_reusable_pending_membership_payment(request.user, plan)
    if reusable_payment and (reusable_payment.snap_token or reusable_payment.snap_redirect_url):
        return JsonResponse({
            'snap_token': reusable_payment.snap_token,
            'redirect_url': reusable_payment.snap_redirect_url,
            'order_id': reusable_payment.order_id,
            'reused': True,
        })

    _cancel_other_pending_membership_payments(request.user)

    order_id = _generate_order_id('MMI-MBR')

    # Create pending Membership
    membership = Membership.objects.create(
        id_user=request.user,
        id_plan=plan,
        status=False,
    )

    # Create Payment record
    payment = Payment.objects.create(
        order_id=order_id,
        id_user=request.user,
        payment_category=Payment.PaymentType.MEMBERSHIP,
        gross_amount=plan.price + 4450,
        id_membership=membership,
    )

    # Request Snap token from Midtrans
    param = {
        'transaction_details': {
            'order_id': order_id,
            'gross_amount': plan.price + 4450,
        },
        'item_details': [
            {
                'id': str(plan.id_plan)[:36],
                'price': plan.price,
                'quantity': 1,
                'name': f'Membership: {plan.plan_name}'[:50],
            },
            {
                'id': 'tax-fee',
                'price': 4450,
                'quantity': 1,
                'name': 'Pajak & Biaya Transaksi',
            }
        ],
        'customer_details': {
            'first_name': (request.user.full_name or 'User')[:20],
            'email': request.user.email,
            'phone': request.user.phone_number or '',
        },
        'callbacks': {
            'finish': _frontend_callback_url('/payment/finish'),
            'unfinish': _frontend_callback_url('/payment/unfinish'),
            'error': _frontend_callback_url('/payment/error'),
        },
        'custom_expiry': {
            'expiry_duration': 60,
            'unit': 'minute'
        },
    }

    try:
        snap = _get_snap()
        transaction = snap.create_transaction(param)
    except Exception as e:
        logger.error('Midtrans create_transaction failed: %s', e)
        payment.delete()
        membership.delete()
        return JsonResponse({'message': f'Gagal membuat transaksi Midtrans: {e}'}, status=502)

    payment.snap_token = transaction['token']
    payment.snap_redirect_url = transaction['redirect_url']
    payment.save(update_fields=['snap_token', 'snap_redirect_url'])

    return JsonResponse({
        'snap_token': transaction['token'],
        'redirect_url': transaction['redirect_url'],
        'order_id': order_id,
    })


def _active_membership_exists(user) -> bool:
    return Membership.objects.filter(
        id_user=user,
        status=True,
    ).exclude(
        expiry_date__lte=timezone.now(),
    ).exists()


def _certification_price_for_user(user, program) -> int:
    member_price = int(program.member_price or 0)
    nonmember_price = int(program.nonmember_price or 0)
    estimated_cost = int(program.estimated_cost or 0)

    if _active_membership_exists(user):
        return member_price or nonmember_price or estimated_cost
    return nonmember_price or estimated_cost


def create_certification_payment_for_registration(request, registration_id):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu'}, status=401)

    from certification.models import Registration as CertificationRegistration

    try:
        registration = CertificationRegistration.objects.select_related('id_program').get(
            id_pendaftaran=registration_id,
            id_user=request.user,
        )
    except CertificationRegistration.DoesNotExist:
        return JsonResponse({'message': 'Pendaftaran sertifikasi tidak ditemukan'}, status=404)

    if registration.paid:
        return JsonResponse({'message': 'Pendaftaran sertifikasi ini sudah dibayar'}, status=400)

    sync_pending_payments_for_user(request.user, limit=20)
    registration.refresh_from_db()
    if registration.paid:
        return JsonResponse({'message': 'Pendaftaran sertifikasi ini sudah dibayar'}, status=400)

    reusable_payment = _find_reusable_pending_certification_payment(request.user, registration)
    if reusable_payment and (reusable_payment.snap_token or reusable_payment.snap_redirect_url):
        if registration.payment_status != 'waiting_payment' or registration.transaction_id != reusable_payment.order_id:
            registration.payment_status = 'waiting_payment'
            registration.transaction_id = reusable_payment.order_id
            registration.payment_url = reusable_payment.snap_redirect_url or None
            registration.save(update_fields=['payment_status', 'transaction_id', 'payment_url'])
        return JsonResponse({
            'snap_token': reusable_payment.snap_token,
            'redirect_url': reusable_payment.snap_redirect_url,
            'order_id': reusable_payment.order_id,
            'gross_amount': reusable_payment.gross_amount,
            'payment_status': registration.payment_status,
            'reused': True,
        })

    _cancel_other_pending_certification_payments(request.user, registration)

    price = _certification_price_for_user(request.user, registration.id_program)
    if price <= 0:
        return JsonResponse({'message': 'Harga sertifikasi belum tersedia'}, status=400)

    order_id = _generate_order_id('MMI-CERT')

    payment = Payment.objects.create(
        order_id=order_id,
        id_user=request.user,
        payment_category=Payment.PaymentType.CERTIFICATION,
        gross_amount=price + 4450,
        id_certification_registration=registration,
    )

    param = {
        'transaction_details': {
            'order_id': order_id,
            'gross_amount': price + 4450,
        },
        'item_details': [
            {
                'id': str(registration.id_program.id_program)[:36],
                'price': price,
                'quantity': 1,
                'name': f'Sertifikasi: {registration.id_program.title}'[:50],
            },
            {
                'id': 'tax-fee',
                'price': 4450,
                'quantity': 1,
                'name': 'Pajak & Biaya Transaksi',
            }
        ],
        'customer_details': {
            'first_name': (registration.nama_lengkap or request.user.full_name or 'User')[:20],
            'email': request.user.email,
            'phone': registration.nomor_hp or request.user.phone_number or '',
        },
        'callbacks': {
            'finish': _frontend_callback_url('/payment/finish'),
            'unfinish': _frontend_callback_url('/payment/unfinish'),
            'error': _frontend_callback_url('/payment/error'),
        },
        'custom_expiry': {
            'expiry_duration': 60,
            'unit': 'minute'
        },
    }

    try:
        snap = _get_snap()
        transaction = snap.create_transaction(param)
    except Exception as e:
        logger.error('Midtrans create_transaction failed: %s', e)
        payment.delete()
        registration.payment_status = 'pending_payment'
        registration.transaction_id = ''
        registration.payment_url = None
        registration.save(update_fields=['payment_status', 'transaction_id', 'payment_url'])
        return JsonResponse({'message': f'Gagal membuat transaksi Midtrans: {e}'}, status=502)

    payment.snap_token = transaction['token']
    payment.snap_redirect_url = transaction['redirect_url']
    payment.save(update_fields=['snap_token', 'snap_redirect_url'])

    registration.paid = False
    registration.payment_status = 'waiting_payment'
    registration.transaction_id = order_id
    registration.payment_url = transaction['redirect_url']
    registration.save(update_fields=['paid', 'payment_status', 'transaction_id', 'payment_url'])

    return JsonResponse({
        'snap_token': transaction['token'],
        'redirect_url': transaction['redirect_url'],
        'order_id': order_id,
        'gross_amount': price,
        'payment_status': registration.payment_status,
    })


@require_POST
def create_certification_payment(request):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu'}, status=401)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'message': 'Invalid JSON'}, status=400)

    registration_id = body.get('registration_id')
    if not registration_id:
        return JsonResponse({'message': 'registration_id is required'}, status=400)

    return create_certification_payment_for_registration(request, registration_id)


# ──────────────────────────────────────────────
# 2) CREATE TRANSACTION — Event Registration
# ──────────────────────────────────────────────
@require_POST
def create_event_payment(request):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu'}, status=401)

    try:
        body = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'message': 'Invalid JSON'}, status=400)

    event_id = body.get('event_id')
    if not event_id:
        return JsonResponse({'message': 'event_id is required'}, status=400)

    try:
        event = Event.objects.only(
            'id_event', 'event_name', 'member_price', 'nonmember_price'
        ).get(id_event=event_id)
    except Event.DoesNotExist:
        return JsonResponse({'message': 'Event tidak ditemukan'}, status=404)

    sync_pending_payments_for_user(request.user, limit=20)

    # Check for PAID registrations only — ignore stale unpaid ones from failed payments
    if Registration.objects.filter(id_user=request.user, id_event=event, paid=True).exists():
        return JsonResponse({'message': 'Kamu sudah terdaftar dan sudah bayar di event ini'}, status=400)

    reusable_payment = _find_reusable_pending_event_payment(request.user, event)
    if reusable_payment and (reusable_payment.snap_token or reusable_payment.snap_redirect_url):
        return JsonResponse({
            'snap_token': reusable_payment.snap_token,
            'redirect_url': reusable_payment.snap_redirect_url,
            'order_id': reusable_payment.order_id,
            'reused': True,
        })

    _cancel_other_pending_event_payments(request.user, event)

    # Clean up stale unpaid registrations from previous failed payment attempts
    Registration.objects.filter(id_user=request.user, id_event=event, paid=False).delete()

    # Determine price based on membership status
    has_active_membership = Membership.objects.filter(
        id_user=request.user,
        status=True,
    ).exclude(
        expiry_date__lte=timezone.now(),
    ).exists()
    price = int(event.member_price) if has_active_membership else int(event.nonmember_price)

    if price <= 0:
        # Free event — register directly without payment
        registration = Registration.objects.create(
            id_user=request.user,
            id_event=event,
            paid=True,
        )
        return JsonResponse({
            'free': True,
            'message': 'Berhasil daftar (event gratis)',
            'registration_id': registration.id_event_registration,
        })

    order_id = _generate_order_id('MMI-EVT')

    # Create registration with paid=False
    registration = Registration.objects.create(
        id_user=request.user,
        id_event=event,
        paid=False,
    )

    payment = Payment.objects.create(
        order_id=order_id,
        id_user=request.user,
        payment_category=Payment.PaymentType.EVENT,
        gross_amount=price + 4450,
        id_registration=registration,
    )

    param = {
        'transaction_details': {
            'order_id': order_id,
            'gross_amount': price + 4450,
        },
        'item_details': [
            {
                'id': str(event.id_event),
                'price': price,
                'quantity': 1,
                'name': f'Event: {event.event_name}'[:50],
            },
            {
                'id': 'tax-fee',
                'price': 4450,
                'quantity': 1,
                'name': 'Pajak & Biaya Transaksi',
            }
        ],
        'customer_details': {
            'first_name': (request.user.full_name or 'User')[:20],
            'email': request.user.email,
            'phone': request.user.phone_number or '',
        },
        'callbacks': {
            'finish': _frontend_callback_url('/payment/finish'),
            'unfinish': _frontend_callback_url('/payment/unfinish'),
            'error': _frontend_callback_url('/payment/error'),
        },
        'custom_expiry': {
            'expiry_duration': 60,
            'unit': 'minute'
        },
    }

    try:
        snap = _get_snap()
        transaction = snap.create_transaction(param)
    except Exception as e:
        logger.error('Midtrans create_transaction failed: %s', e)
        payment.delete()
        registration.delete()
        return JsonResponse({'message': f'Gagal membuat transaksi Midtrans: {e}'}, status=502)

    payment.snap_token = transaction['token']
    payment.snap_redirect_url = transaction['redirect_url']
    payment.save(update_fields=['snap_token', 'snap_redirect_url'])

    return JsonResponse({
        'snap_token': transaction['token'],
        'redirect_url': transaction['redirect_url'],
        'order_id': order_id,
    })


# ──────────────────────────────────────────────
# 3) WEBHOOK — Midtrans Notification Handler
# ──────────────────────────────────────────────
@csrf_exempt
@require_POST
def notification_handler(request):
    """
    Receives async payment status updates from Midtrans.
    Verifies SHA-512 signature before updating internal state.
    """
    try:
        notification = json.loads(request.body)
    except json.JSONDecodeError:
        return JsonResponse({'message': 'Invalid JSON'}, status=400)

    order_id = notification.get('order_id', '')
    status_code = notification.get('status_code', '')
    gross_amount = notification.get('gross_amount', '')
    signature_key = notification.get('signature_key', '')
    server_key = settings.MIDTRANS_SERVER_KEY

    # Verify signature: SHA512(order_id + status_code + gross_amount + server_key)
    expected_signature = hashlib.sha512(
        f"{order_id}{status_code}{gross_amount}{server_key}".encode()
    ).hexdigest()

    if expected_signature != signature_key:
        logger.warning('Invalid signature for order %s', order_id)
        return JsonResponse({'message': 'Invalid signature'}, status=403)

    try:
        payment = Payment.objects.select_related(
            'id_membership',
            'id_membership__id_plan',
            'id_registration',
            'id_certification_registration',
            'id_certification_registration__id_program',
        ).get(order_id=order_id)
    except Payment.DoesNotExist:
        return JsonResponse({'message': 'Payment not found'}, status=404)

    _update_payment_from_midtrans_response(payment, notification)

    return JsonResponse({'message': 'OK'})


def _activate_payment(payment: Payment):
    """Activate the related membership or mark event registration as paid."""
    if _has_newer_successful_equivalent_payment(payment):
        logger.info('Skipping activation for superseded payment %s', payment.order_id)
        _cancel_payment(payment)
        return

    if payment.payment_category == Payment.PaymentType.MEMBERSHIP and payment.id_membership:
        membership = payment.id_membership
        if membership.start_date and membership.expiry_date:
            expected_status = membership.expiry_date > timezone.now()
            if membership.status != expected_status:
                membership.status = expected_status
                membership.save(update_fields=['status'])
            logger.info('Membership %s already activated for order %s', membership.id_membership, payment.order_id)
            _cleanup_superseded_pending_payments(payment)
            _sync_finance_payment(payment)
            return

        activated_at = timezone.now()
        membership.status = True
        membership.start_date = activated_at
        duration_months = membership.id_plan.duration_months if membership.id_plan else 12
        membership.expiry_date = _add_months(activated_at, duration_months)
        membership.save(update_fields=['status', 'start_date', 'expiry_date'])
        logger.info('Membership %s activated for order %s', membership.id_membership, payment.order_id)
        _cleanup_superseded_pending_payments(payment)
        _sync_finance_payment(payment)

    elif payment.payment_category == Payment.PaymentType.EVENT and payment.id_registration:
        registration = payment.id_registration
        registration.paid = True
        registration.save(update_fields=['paid'])
        logger.info('Registration %s paid for order %s', registration.id_event_registration, payment.order_id)
        _cleanup_superseded_pending_payments(payment)
        _sync_finance_payment(payment)

    elif payment.payment_category == Payment.PaymentType.CERTIFICATION and payment.id_certification_registration:
        registration = payment.id_certification_registration
        registration.paid = True
        registration.payment_status = 'paid'
        registration.transaction_id = payment.midtrans_transaction_id or payment.order_id
        registration.payment_url = payment.snap_redirect_url or registration.payment_url
        registration.save(update_fields=['paid', 'payment_status', 'transaction_id', 'payment_url'])
        logger.info('Certification registration %s paid for order %s', registration.id_pendaftaran, payment.order_id)
        _cleanup_superseded_pending_payments(payment)
        _sync_finance_payment(payment)


def _sync_finance_payment(payment: Payment):
    try:
        from finance.services import sync_successful_payments
        sync_successful_payments()
    except Exception:
        logger.warning('Failed to sync finance transaction for payment %s', payment.order_id, exc_info=True)


def _cancel_payment(payment: Payment):
    """Clean up on failed/expired payments."""
    if payment.payment_category == Payment.PaymentType.MEMBERSHIP and payment.id_membership:
        membership = payment.id_membership
        if not membership.status:
            membership.delete()
            logger.info('Pending membership deleted for expired order %s', payment.order_id)

    elif payment.payment_category == Payment.PaymentType.EVENT and payment.id_registration:
        registration = payment.id_registration
        if not registration.paid:
            registration.delete()
            logger.info('Unpaid registration deleted for expired order %s', payment.order_id)

    elif payment.payment_category == Payment.PaymentType.CERTIFICATION and payment.id_certification_registration:
        registration = payment.id_certification_registration
        if not registration.paid:
            registration_id = registration.id_pendaftaran
            from certification.views import delete_pendaftaran

            delete_pendaftaran(registration)
            logger.info('Unpaid certification registration %s deleted for expired order %s', registration_id, payment.order_id)


# ──────────────────────────────────────────────
# 4) PAYMENT STATUS CHECK
# ──────────────────────────────────────────────
@require_GET
def payment_status(request, order_id):
    """Frontend can poll this to check current transaction status."""
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu'}, status=401)

    try:
        payment = Payment.objects.only(
            'order_id', 'transaction_status', 'payment_method',
            'gross_amount', 'payment_category', 'created_at',
        ).get(order_id=order_id, id_user=request.user)
    except Payment.DoesNotExist:
        return JsonResponse({'message': 'Payment not found'}, status=404)

    if payment.transaction_status == Payment.Status.PENDING:
        try:
            payment = Payment.objects.select_related(
                'id_membership',
                'id_membership__id_plan',
                'id_registration',
                'id_certification_registration',
                'id_certification_registration__id_program',
            ).get(order_id=order_id, id_user=request.user)
            sync_payment_with_midtrans(payment)
            payment.refresh_from_db()
        except Exception as exc:
            logger.warning('Failed to sync payment status for %s: %s', order_id, exc)
            exc_str = str(exc).lower()
            if "404" in exc_str or "doesn't exist" in exc_str or "not found" in exc_str:
                if timezone.now() - payment.created_at > timezone.timedelta(hours=24):
                    _cancel_pending_payment_locally(payment)
                    payment.refresh_from_db()

    return JsonResponse({
        'order_id': payment.order_id,
        'status': payment.transaction_status,
        'payment_method': payment.payment_method,
        'gross_amount': payment.gross_amount,
        'category': payment.payment_category,
        'created_at': payment.created_at.isoformat(),
    })


# ──────────────────────────────────────────────
# 4b) CONFIRM — query Midtrans directly & update
# ──────────────────────────────────────────────
@require_POST
def confirm_payment(request, order_id):
    """
    Frontend calls this after Snap popup closes (onSuccess/onPending).
    Queries Midtrans Status API directly to get real-time status,
    then updates the local Payment record — no webhook needed.
    """
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu'}, status=401)

    try:
        payment = Payment.objects.select_related(
            'id_membership',
            'id_membership__id_plan',
            'id_registration',
            'id_certification_registration',
            'id_certification_registration__id_program',
        ).get(order_id=order_id, id_user=request.user)
    except Payment.DoesNotExist:
        return JsonResponse({'message': 'Payment not found'}, status=404)

    try:
        status = sync_payment_with_midtrans(payment)
    except Exception as e:
        logger.error('Midtrans status check failed for %s: %s', order_id, e)
        return JsonResponse({'message': f'Gagal cek status Midtrans: {e}'}, status=502)

    payment.refresh_from_db()
    is_success = payment.transaction_status in (Payment.Status.CAPTURE, Payment.Status.SETTLEMENT)

    return JsonResponse({
        'order_id': payment.order_id,
        'status': status,
        'payment_method': payment.payment_method,
        'activated': is_success,
    })


@require_GET
def resume_payment(request, order_id):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu'}, status=401)

    try:
        payment = Payment.objects.select_related(
            'id_membership',
            'id_membership__id_plan',
            'id_registration',
            'id_certification_registration',
            'id_certification_registration__id_program',
        ).get(order_id=order_id, id_user=request.user)
    except Payment.DoesNotExist:
        return JsonResponse({'message': 'Payment not found'}, status=404)

    try:
        if payment.transaction_status == Payment.Status.PENDING:
            sync_payment_with_midtrans(payment)
            payment.refresh_from_db()
    except Exception as e:
        logger.error('Midtrans resume sync failed for %s: %s', order_id, e)
        exc_str = str(e).lower()
        if "404" in exc_str or "doesn't exist" in exc_str or "not found" in exc_str:
            if timezone.now() - payment.created_at > timezone.timedelta(hours=1):
                _cancel_pending_payment_locally(payment)
                payment.refresh_from_db()
                return JsonResponse({'message': 'Pembayaran ini sudah melewati batas waktu 1 jam dan telah dibatalkan.'}, status=404)
            # If it's a fresh Snap transaction (under 24h), it might just not be created in Core API yet.
            # We don't cancel it, we just return the existing token to let them resume.
            pass
        else:
            return JsonResponse({'message': f'Gagal sinkronisasi pembayaran: {e}'}, status=502)

    can_resume = payment.transaction_status == Payment.Status.PENDING and bool(
        payment.snap_token or payment.snap_redirect_url
    )

    return JsonResponse({
        'order_id': payment.order_id,
        'status': payment.transaction_status,
        'payment_method': payment.payment_method,
        'can_resume': can_resume,
        'snap_token': payment.snap_token if can_resume else '',
        'redirect_url': payment.snap_redirect_url if can_resume else '',
    })


# ──────────────────────────────────────────────
# 5) TRANSACTION HISTORY
# ──────────────────────────────────────────────
@require_GET
def transaction_history(request):
    """Returns all payment transactions for the current user."""
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu'}, status=401)

    sync_pending_payments_for_user(request.user)

    payments = _payment_queryset().filter(id_user=request.user).order_by('-created_at')

    transactions = []
    for p in payments:
        # Build a human-readable title
        if p.payment_category == Payment.PaymentType.MEMBERSHIP and p.id_membership:
            plan_name = p.id_membership.id_plan.plan_name if p.id_membership.id_plan else 'Membership'
            title = f'Membership: {plan_name}'
        elif p.payment_category == Payment.PaymentType.EVENT and p.id_registration:
            event_name = p.id_registration.id_event.event_name if p.id_registration.id_event else 'Event'
            title = f'Event: {event_name}'
        elif p.payment_category == Payment.PaymentType.CERTIFICATION and p.id_certification_registration:
            program_title = (
                p.id_certification_registration.id_program.title
                if p.id_certification_registration.id_program
                else 'Sertifikasi'
            )
            title = f'Sertifikasi: {program_title}'
        elif p.payment_category == Payment.PaymentType.MEMBERSHIP:
            title = 'Membership Payment'
        elif p.payment_category == Payment.PaymentType.EVENT:
            title = 'Event Payment'
        elif p.payment_category == Payment.PaymentType.CERTIFICATION:
            title = 'Certification Payment'
        else:
            title = f'Payment {p.order_id}'

        transactions.append({
            'order_id': p.order_id,
            'title': title,
            'category': p.payment_category,
            'gross_amount': p.gross_amount,
            'status': p.transaction_status,
            'can_resume': p.transaction_status == Payment.Status.PENDING and bool(p.snap_token or p.snap_redirect_url),
            'payment_method': p.payment_method or '-',
            'created_at': p.created_at.isoformat(),
            'date': p.created_at.strftime('%d %b %Y'),
        })

    return JsonResponse({'transactions': transactions})

import json
from datetime import datetime, timezone as datetime_timezone

from django.conf import settings
from django.contrib.auth import login as auth_login, logout as auth_logout
from django.core.mail import send_mail
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .forms import ForgotAccountForm, LoginForm, ProfileUpdateForm, RegisterForm, ResetPasswordForm
from .tokens import create_auth_token
from django.db.models import Prefetch
from .models import CustomUser
from membership.models import Membership, MembershipPlan

RECOVERY_CODE_TTL_MINUTES = 15
MIN_AWARE_DATETIME = datetime.min.replace(tzinfo=datetime_timezone.utc)

def parse_request_data(request):
    if request.content_type and 'application/json' in request.content_type:
        try:
            return json.loads(request.body.decode('utf-8') or '{}')
        except json.JSONDecodeError:
            return {}
    return request.POST.dict()

def form_errors(form):
    return {
        field: [error['message'] for error in errors]
        for field, errors in form.errors.get_json_data().items()
    }


def resolve_current_membership(memberships):
    active_memberships = []
    pending_memberships = []
    expired_memberships = []

    for membership in memberships:
        membership.sync_status()
        if membership.is_active_now:
            active_memberships.append(membership)
        elif not membership.is_expired and not membership.status:
            pending_memberships.append(membership)
        elif membership.expiry_date:
            expired_memberships.append(membership)

    if active_memberships:
        active_memberships.sort(
            key=lambda membership: (
                membership.expiry_date or MIN_AWARE_DATETIME,
                membership.start_date or MIN_AWARE_DATETIME,
            ),
            reverse=True,
        )
        return active_memberships[0]

    if pending_memberships:
        pending_memberships.sort(
            key=lambda membership: (
                membership.start_date or MIN_AWARE_DATETIME,
                membership.expiry_date or MIN_AWARE_DATETIME,
            ),
            reverse=True,
        )
        return pending_memberships[0]

    if expired_memberships:
        expired_memberships.sort(
            key=lambda membership: (
                membership.expiry_date or MIN_AWARE_DATETIME,
                membership.start_date or MIN_AWARE_DATETIME,
            ),
            reverse=True,
        )
        return expired_memberships[0]

    return None

def serialize_membership(user):
    memberships = list(user.memberships.select_related('id_plan').only(
        'id_membership', 'status', 'start_date', 'expiry_date',
        'id_plan__plan_name', 'id_plan__duration_days', 'id_plan__price'
    ))
    membership = resolve_current_membership(memberships)
    if membership is None:
        return None
        
    duration_months = membership.id_plan.duration_months
    if membership.start_date and membership.expiry_date:
        diff_days = (membership.expiry_date.date() - membership.start_date.date()).days
        if diff_days > 0:
            duration_months = max(1, round(diff_days / 30.44))

    return {
        'memberId': str(membership.id_membership),
        'planName': membership.id_plan.plan_name,
        'status': membership.status,
        'startDate': membership.start_date.isoformat() if membership.start_date else None,
        'expiryDate': membership.expiry_date.isoformat() if membership.expiry_date else None,
        'durationMonths': duration_months,
        'planPrice': membership.id_plan.price,
    }

def serialize_user(user):
    is_admin = bool(user.is_staff or user.is_superuser)
    
    roles = list(user.groups.values_list('name', flat=True))

    return {
        'idUser': str(user.id_user),
        'username': user.username,
        'fullName': user.full_name,
        'email': user.email,
        'phoneNumber': user.phone_number or '',
        'institution': user.institution or '',
        'address': user.address or '',
        'joinedAt': user.date_joined.isoformat(),
        'membership': serialize_membership(user),
        'isAdmin': is_admin,
        'roles': roles,
    }


def auth_payload(message, user, remember_me):
    token_age = settings.REMEMBER_ME_SESSION_AGE if remember_me else settings.AUTH_TOKEN_SESSION_AGE
    return {
        'message': message,
        'user': serialize_user(user),
        'authToken': create_auth_token(user, token_age),
    }

def configure_session(request, remember_me):
    if remember_me:
        request.session.set_expiry(settings.REMEMBER_ME_SESSION_AGE)
    else:
        request.session.set_expiry(0)
    request.session.modified = True


def json_form_response(form, message, status=400):
    return JsonResponse({'message': message, 'errors': form_errors(form)}, status=status)

@require_GET
@ensure_csrf_cookie
def csrf_view(request):
    # Kembalikan token di body agar frontend cross-origin bisa membacanya.
    # document.cookie tidak bisa dibaca lintas domain, jadi frontend harus
    # menyimpan token ini di memory dan mengirimnya sebagai header X-CSRFToken.
    return JsonResponse({'message': 'CSRF cookie ready.', 'csrfToken': get_token(request)})

@require_GET
@ensure_csrf_cookie
def me_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({'authenticated': False, 'user': None})
    return JsonResponse({'authenticated': True, 'user': serialize_user(request.user)})

@require_POST
def register_view(request):
    if request.user.is_authenticated:
        return JsonResponse({'message': 'Anda sudah login.', 'user': serialize_user(request.user)}, status=400)

    form = RegisterForm(parse_request_data(request))
    if not form.is_valid():
        return json_form_response(form, 'Registrasi gagal. Periksa data Anda.')

    user = form.save()
    auth_login(request, user)
    configure_session(request, form.cleaned_data.get('remember_me'))
    remember_me = form.cleaned_data.get('remember_me')
    return JsonResponse(auth_payload(f'Akun berhasil dibuat. Selamat datang, {user.display_name}.', user, remember_me), status=201)

@require_POST
def login_view(request):
    form = LoginForm(request, parse_request_data(request))
    if not form.is_valid():
        return json_form_response(form, 'Login gagal. Periksa kembali email dan password Anda.')

    auth_login(request, form.user)
    configure_session(request, form.cleaned_data.get('remember_me'))
    remember_me = form.cleaned_data.get('remember_me')
    return JsonResponse(auth_payload(f'Selamat datang kembali, {form.user.display_name}.', form.user, remember_me))

@require_POST
def logout_view(request):
    auth_logout(request)
    return JsonResponse({'message': 'Sesi berhasil diakhiri.'})


@require_POST
def forgot_account_view(request):
    form = ForgotAccountForm(parse_request_data(request))
    if not form.is_valid():
        return json_form_response(form, 'Email pemulihan tidak valid.')

    user = form.cleaned_data and form.cleaned_data.get('email')
    account = None
    if user:
        account = CustomUser.objects.filter(email=user).first()

    payload = {
        'message': 'Jika email terdaftar, kode pemulihan telah dibuat.',
        'expiresInMinutes': RECOVERY_CODE_TTL_MINUTES,
    }
    if account is not None:
        recovery_code = account.issue_recovery_code(ttl_minutes=RECOVERY_CODE_TTL_MINUTES)
        account.save(update_fields=['recovery_code_hash', 'recovery_code_expires_at'])
        if settings.DEBUG:
            payload['developmentRecoveryCode'] = recovery_code
            
        send_mail(
            subject='[PENTING] Kode Pemulihan Akun MMI',
            message=f'Halo {account.display_name},\n\nKami menerima permintaan untuk mengubah kata sandi akun Anda.\n\nUntuk menyetujui (approve) dan melanjutkan proses ini, silakan masukkan kode pemulihan berikut:\n\n{recovery_code}\n\nKode ini hanya berlaku selama {RECOVERY_CODE_TTL_MINUTES} menit.\nJika Anda tidak pernah merasa memintanya, segera amankan akun Anda.',
            from_email=getattr(settings, 'DEFAULT_FROM_EMAIL', 'noreply@mmi.com'),
            recipient_list=[account.email],
            fail_silently=True,
        )

    return JsonResponse(payload)

@require_POST
def reset_password_view(request):
    form = ResetPasswordForm(parse_request_data(request))
    if not form.is_valid():
        return json_form_response(form, 'Reset password gagal. Cek kembali data pemulihan Anda.')

    user = form.user
    user.set_password(form.cleaned_data['password'])
    user.clear_recovery_code()
    user.save(update_fields=['password', 'recovery_code_hash', 'recovery_code_expires_at'])

    auth_login(request, user)
    configure_session(request, form.cleaned_data.get('remember_me'))
    remember_me = form.cleaned_data.get('remember_me')
    return JsonResponse(auth_payload('Password berhasil diperbarui dan Anda sudah login.', user, remember_me))

@require_http_methods(['GET', 'PATCH'])
def profile_view(request):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Anda harus login terlebih dahulu.'}, status=401)

    if request.method == 'GET':
        return JsonResponse({'user': serialize_user(request.user)})

    form = ProfileUpdateForm(parse_request_data(request), instance=request.user)
    if not form.is_valid():
        return json_form_response(form, 'Profil gagal diperbarui.')

    user = form.save()
    return JsonResponse({'message': 'Profil berhasil diperbarui.', 'user': serialize_user(user)})

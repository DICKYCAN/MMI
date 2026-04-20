import json
from django.conf import settings
from django.contrib.auth import login as auth_login, logout as auth_logout
from django.core.mail import send_mail
from django.http import JsonResponse
from django.views.decorators.csrf import ensure_csrf_cookie
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .forms import ForgotAccountForm, LoginForm, ProfileUpdateForm, RegisterForm, ResetPasswordForm
from django.db.models import Prefetch
from .models import CustomUser, Membership, MembershipPlan

RECOVERY_CODE_TTL_MINUTES = 15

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

def serialize_membership(user):
    membership = user.memberships.select_related('id_plan').only(
        'id_membership', 'status', 'start_date', 'expiry_date', 'id_plan__plan_name'
    ).order_by('-expiry_date', '-start_date').first()
    if membership is None:
        return None
    return {
        'memberId': str(membership.id_membership),
        'planName': membership.id_plan.plan_name,
        'status': membership.status,
        'startDate': membership.start_date.isoformat() if membership.start_date else None,
        'expiryDate': membership.expiry_date.isoformat() if membership.expiry_date else None,
    }

def serialize_user(user):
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
    return JsonResponse({'message': 'CSRF cookie ready.'})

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
    return JsonResponse(
        {'message': f'Akun berhasil dibuat. Selamat datang, {user.display_name}.', 'user': serialize_user(user)},
        status=201,
    )

@require_POST
def login_view(request):
    form = LoginForm(request, parse_request_data(request))
    if not form.is_valid():
        return json_form_response(form, 'Login gagal. Periksa kembali email dan password Anda.')

    auth_login(request, form.user)
    configure_session(request, form.cleaned_data.get('remember_me'))
    return JsonResponse(
        {'message': f'Selamat datang kembali, {form.user.display_name}.', 'user': serialize_user(form.user)}
    )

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
    return JsonResponse(
        {'message': 'Password berhasil diperbarui dan Anda sudah login.', 'user': serialize_user(user)}
    )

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

@require_http_methods(['GET', 'POST', 'PUT', 'DELETE'])
def membership_plans_view(request):
    if request.method == 'GET':
        plans = MembershipPlan.objects.only('id_plan', 'plan_name', 'price', 'duration_days').order_by('price')
        plans_data = [
            {
                'id': str(plan.id_plan),
                'name': plan.plan_name,
                'price': plan.price,
                'duration': str(plan.duration_days),
            }
            for plan in plans
        ]
        return JsonResponse({'plans': plans_data})
    
    # We should require staff/admin for below methods ideally, but keeping it simple based on requirements
    if not request.user.is_authenticated or not request.user.is_staff:
        return JsonResponse({'message': 'Unauthorized. Akses ditolak.'}, status=403)

    data = parse_request_data(request)
    
    if request.method == 'POST':
        plan = MembershipPlan.objects.create(
            plan_name=data.get('name', 'New Plan'),
            price=int(data.get('price', 0) if str(data.get('price', '')).isdigit() else str(data.get('price', '0')).replace('$', '').replace(',', '')),
            duration_days=int(data.get('duration', 30))
        )
        return JsonResponse({
            'message': 'Plan created',
            'plan': {
                'id': str(plan.id_plan),
                'name': plan.plan_name,
                'price': f"${plan.price}",
                'duration': str(plan.duration_days),
            }
        })
        
    elif request.method == 'PUT':
        plan_id = data.get('id')
        try:
            plan = MembershipPlan.objects.get(id_plan=plan_id)
            plan.plan_name = data.get('name', plan.plan_name)
            
            raw_price = str(data.get('price', plan.price))
            # Clean string price like "$1,000" to int
            clean_price = raw_price.replace('$', '').replace(',', '').replace('Rp', '').replace('.', '').strip()
            if clean_price.isdigit():
                plan.price = int(clean_price)
                
            plan.duration_days = int(data.get('duration', plan.duration_days))
            plan.save()
            return JsonResponse({
                'message': 'Plan updated',
                'plan': {
                    'id': str(plan.id_plan),
                    'name': plan.plan_name,
                    'price': f"${plan.price}",
                    'duration': str(plan.duration_days),
                }
            })
        except MembershipPlan.DoesNotExist:
            return JsonResponse({'message': 'Plan not found'}, status=404)
            
    elif request.method == 'DELETE':
        plan_id = data.get('id')
        try:
            plan = MembershipPlan.objects.get(id_plan=plan_id)
            plan.delete()
            return JsonResponse({'message': 'Plan deleted'})
        except MembershipPlan.DoesNotExist:
            return JsonResponse({'message': 'Plan not found'}, status=404)
        except Exception as e:
            return JsonResponse({'message': str(e)}, status=400)


@require_GET
def all_memberships_view(request):
    if not request.user.is_authenticated or not request.user.is_staff:
        return JsonResponse({'message': 'Unauthorized. Akses ditolak.'}, status=403)
        
    latest_memberships = Membership.objects.select_related('id_plan').order_by('-expiry_date', '-start_date')
    users = CustomUser.objects.only(
        'id_user', 'full_name', 'username', 'email', 'date_joined'
    ).prefetch_related(
        Prefetch('memberships', queryset=latest_memberships, to_attr='latest_membership_list')
    )
    members_data = []
    
    for u in users:
        # Get the latest membership from prefetched list to avoid N+1 query
        membership = u.latest_membership_list[0] if u.latest_membership_list else None
        if membership:
            status = 'Member' if membership.status else 'Non-Member'
            reg_date = membership.start_date.strftime('%b %d, %Y') if membership.start_date else '-'
            exp_date = membership.expiry_date.strftime('%b %d, %Y') if membership.expiry_date else '-'
        else:
            status = 'Non-Member'
            reg_date = u.date_joined.strftime('%b %d, %Y')
            exp_date = '-'
            
        members_data.append({
            'id': str(u.id_user).split('-')[0].upper(), # simplified ID format for UI matching
            'name': u.display_name,
            'email': u.email,
            'registrationDate': reg_date,
            'expirationDate': exp_date,
            'status': status,
            'rawUserId': str(u.id_user),
        })
        
    return JsonResponse({'members': members_data})




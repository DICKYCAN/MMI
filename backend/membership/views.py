import json
import datetime
from django.utils.dateparse import parse_date
from django.utils import timezone

from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_http_methods
from django.db.models import Prefetch

from users.views import resolve_current_membership
from users.models import CustomUser
from users.permissions import staff_required
from .models import MembershipPlan, Membership

def parse_request_data(request):
    if request.content_type and 'application/json' in request.content_type:
        try:
            return json.loads(request.body.decode('utf-8') or '{}')
        except json.JSONDecodeError:
            return {}
    return request.POST.dict()


def parse_duration_months(raw_duration, default=12):
    try:
        duration = int(raw_duration)
    except (TypeError, ValueError):
        return default
    return duration if duration > 0 else default

@require_http_methods(['GET', 'PUT'])
def membership_plans_view(request):
    if request.method == 'GET':
        plans = MembershipPlan.objects.only('id_plan', 'plan_name', 'price', 'duration_days').order_by('price')
        plans_data = [
            {
                'id': str(plan.id_plan),
                'name': plan.plan_name,
                'price': plan.price,
                'duration': str(plan.duration_months),
            }
            for plan in plans
        ]
        return JsonResponse({'plans': plans_data})
    
    denied = staff_required(request)
    if denied:
        return denied

    data = parse_request_data(request)
    
    if request.method == 'PUT':
        plan_id = data.get('id')
        try:
            plan = MembershipPlan.objects.get(id_plan=plan_id)
            plan.plan_name = data.get('name', plan.plan_name)
            
            raw_price = str(data.get('price', plan.price))
            # Clean string price like "$1,000" to int
            clean_price = raw_price.replace('$', '').replace(',', '').replace('Rp', '').replace('.', '').strip()
            if clean_price.isdigit():
                plan.price = int(clean_price)
                
            plan.duration_days = parse_duration_months(data.get('duration'), default=plan.duration_months)
            plan.save()
            return JsonResponse({
                'message': 'Plan updated',
                'plan': {
                    'id': str(plan.id_plan),
                    'name': plan.plan_name,
                    'price': f"${plan.price}",
                    'duration': str(plan.duration_months),
                }
            })
        except MembershipPlan.DoesNotExist:
            return JsonResponse({'message': 'Plan not found'}, status=404)
            

@require_GET
def all_memberships_view(request):
    denied = staff_required(request)
    if denied:
        return denied
        
    latest_memberships = Membership.objects.select_related('id_plan')
    users = CustomUser.objects.only(
        'id_user', 'full_name', 'username', 'email', 'date_joined',
        'phone_number', 'institution', 'address'
    ).prefetch_related(
        Prefetch('memberships', queryset=latest_memberships, to_attr='latest_membership_list')
    )
    members_data = []
    
    for u in users:
        membership = resolve_current_membership(u.latest_membership_list)
        if membership:
            status = 'Member' if membership.is_active_now else 'Non-Member'
            reg_date = membership.start_date.strftime('%b %d, %Y') if membership.start_date else '-'
            exp_date = membership.expiry_date.strftime('%b %d, %Y') if membership.expiry_date else '-'
            raw_id = str(membership.id_membership)
        else:
            status = 'Non-Member'
            reg_date = u.date_joined.strftime('%b %d, %Y')
            exp_date = '-'
            raw_id = str(u.id_user)
            
        members_data.append({
            'id': f"MMI-{raw_id.split('-')[0].upper()}",
            'name': u.display_name,
            'email': u.email,
            'registrationDate': reg_date,
            'expirationDate': exp_date,
            'status': status,
            'rawUserId': str(u.id_user),
            'phoneNumber': u.phone_number or '-',
            'institution': u.institution or '-',
            'address': u.address or '-',
        })
        
    return JsonResponse({'members': members_data})


@require_http_methods(['PATCH'])
def edit_membership_view(request):
    """
    Admin-only. Mengubah expiry_date membership seorang user.
    Jika user belum punya membership, buat membership baru (status=True).
    Body: { "user_id": "<uuid>", "expiry_date": "YYYY-MM-DD" }
    """
    denied = staff_required(request)
    if denied:
        return denied

    data = parse_request_data(request)
    user_id = data.get('user_id')
    expiry_date_str = data.get('expiry_date')

    if not user_id or not expiry_date_str:
        return JsonResponse({'message': 'user_id dan expiry_date wajib diisi.'}, status=400)

    parsed_date = parse_date(expiry_date_str)
    if not parsed_date:
        return JsonResponse({'message': 'Format tanggal tidak valid. Gunakan YYYY-MM-DD.'}, status=400)

    # Konversi date -> datetime (end of day, timezone aware)
    expiry_dt = timezone.make_aware(
        datetime.datetime.combine(parsed_date, datetime.time(23, 59, 59))
    )

    if expiry_dt <= timezone.now():
        return JsonResponse({'message': 'Tanggal kadaluarsa harus di masa depan.'}, status=400)

    try:
        user = CustomUser.objects.get(id_user=user_id)
    except CustomUser.DoesNotExist:
        return JsonResponse({'message': 'User tidak ditemukan.'}, status=404)

    # Cari membership aktif atau buat baru
    membership = Membership.objects.filter(id_user=user).order_by('-start_date').first()

    if membership:
        membership.expiry_date = expiry_dt
        membership.status = True  # Aktifkan kembali jika sebelumnya expired
        membership.save(update_fields=['expiry_date', 'status'])
    else:
        # Buat membership baru jika belum ada, gunakan plan pertama (termurah)
        default_plan = MembershipPlan.objects.order_by('price').first()
        if not default_plan:
            return JsonResponse({'message': 'Tidak ada plan membership tersedia.'}, status=500)
        membership = Membership.objects.create(
            id_user=user,
            id_plan=default_plan,
            status=True,
            start_date=timezone.now(),
            expiry_date=expiry_dt,
        )

    return JsonResponse({
        'message': 'Membership berhasil diperbarui.',
        'membership': {
            'id': str(membership.id_membership),
            'user': user.display_name,
            'expiry_date': membership.expiry_date.strftime('%b %d, %Y'),
            'status': 'Aktif' if membership.status else 'Nonaktif',
        }
    })

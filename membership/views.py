import json

from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_http_methods
from django.db.models import Prefetch

from users.views import resolve_current_membership
from users.models import CustomUser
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

@require_http_methods(['GET', 'POST', 'PUT', 'DELETE'])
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
    
    # We should require staff/admin for below methods ideally, but keeping it simple based on requirements
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Unauthorized. Akses ditolak.'}, status=403)

    data = parse_request_data(request)
    
    if request.method == 'POST':
        plan = MembershipPlan.objects.create(
            plan_name=data.get('name', 'New Plan'),
            price=int(data.get('price', 0) if str(data.get('price', '')).isdigit() else str(data.get('price', '0')).replace('$', '').replace(',', '')),
            duration_days=parse_duration_months(data.get('duration'))
        )
        return JsonResponse({
            'message': 'Plan created',
            'plan': {
                'id': str(plan.id_plan),
                'name': plan.plan_name,
                'price': f"${plan.price}",
                'duration': str(plan.duration_months),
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
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Unauthorized. Akses ditolak.'}, status=403)
        
    latest_memberships = Membership.objects.select_related('id_plan')
    users = CustomUser.objects.only(
        'id_user', 'full_name', 'username', 'email', 'date_joined'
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

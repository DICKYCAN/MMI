from functools import wraps
from django.http import JsonResponse


def is_staff_user(user):
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


def staff_required(request):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu.'}, status=401)
    if not is_staff_user(request.user):
        return JsonResponse({'message': 'Anda tidak memiliki akses admin.'}, status=403)
    return None


def role_required(allowed_roles):
    """
    Decorator for views that checks whether a user has a particular role,
    returning JsonResponse 403 if necessary.
    """
    def decorator(view_func):
        @wraps(view_func)
        def _wrapped_view(request, *args, **kwargs):
            if not request.user.is_authenticated:
                return JsonResponse({'message': 'Login terlebih dahulu.'}, status=401)
            
            if request.user.is_superuser:
                return view_func(request, *args, **kwargs)
                
            user_roles = set(request.user.groups.values_list('name', flat=True))
            
            # Chairman always has access to all protected endpoints
            if 'Chairman' in user_roles:
                return view_func(request, *args, **kwargs)
                
            # Check if any of the user's roles are in the allowed_roles
            if not user_roles.intersection(set(allowed_roles)):
                return JsonResponse({'message': 'Anda tidak memiliki hak akses untuk resource ini.'}, status=403)
                
            return view_func(request, *args, **kwargs)
        return _wrapped_view
    return decorator

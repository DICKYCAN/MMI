from django.http import JsonResponse


def is_staff_user(user):
    return bool(user and user.is_authenticated and (user.is_staff or user.is_superuser))


def staff_required(request):
    if not request.user.is_authenticated:
        return JsonResponse({'message': 'Login terlebih dahulu.'}, status=401)
    if not is_staff_user(request.user):
        return JsonResponse({'message': 'Anda tidak memiliki akses admin.'}, status=403)
    return None

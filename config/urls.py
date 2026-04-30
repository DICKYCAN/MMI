from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def backend_status(_request):
    return JsonResponse({'detail': 'MMI backend is running.'})

urlpatterns = [
    path('', backend_status, name='backend-status'),
    path('admin/', admin.site.urls),
    path('api/auth/', include('users.urls')),
    path('api/membership/', include('membership.urls')),
    path('api/finance/', include('finance.urls')),
]

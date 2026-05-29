from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
from django.conf import settings
from django.conf.urls.static import static


def backend_status(_request):
    return JsonResponse({'detail': 'MMI backend is running.'})

urlpatterns = [
    path('', backend_status, name='backend-status'),
    path('admin/', admin.site.urls),
    path('api/auth/', include('users.urls')),
    path('api/membership/', include('membership.urls')),
    path('api/events/', include('event.urls')),
    path('api/certification/', include('certification.urls')),
    path('api/payment/', include('payment.urls')),
    path('api/finance/', include('finance.urls')),
]

if settings.DEBUG and settings.USE_LOCAL_MEDIA_FILES:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)

from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path
<<<<<<< HEAD
from django.conf import settings
from django.conf.urls.static import static
=======
>>>>>>> origin/main


def backend_status(_request):
    return JsonResponse({'detail': 'MMI backend is running.'})

urlpatterns = [
    path('', backend_status, name='backend-status'),
    path('admin/', admin.site.urls),
    path('api/auth/', include('users.urls')),
    path('api/membership/', include('membership.urls')),
<<<<<<< HEAD
    path('api/events/', include('event.urls')),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
=======
]
>>>>>>> origin/main

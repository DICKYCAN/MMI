
import os
from pathlib import Path

import dj_database_url
from dotenv import load_dotenv
from django.core.exceptions import ImproperlyConfigured

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / '.env')


def env_bool(name, default=False):
    return os.environ.get(name, str(default)).lower() in ('1', 'true', 'yes', 'on')


# Quick-start development settings - unsuitable for production
# See https://docs.djangoproject.com/en/4.2/howto/deployment/checklist/

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = env_bool('DEBUG', not env_bool('RENDER', False))

# SECRET_KEY harus berupa string acak panjang yang UNIK untuk Django.
# Jangan reuse key dari layanan lain (Midtrans, Supabase, dll.) —
# kompromi satu key tidak boleh menyebabkan kompromi yang lain.
SECRET_KEY = os.environ.get('SECRET_KEY')
if not SECRET_KEY:
    if DEBUG:
        SECRET_KEY = 'django-insecure-x9gqg9&#s7)o61l7e)1_z%ps7om%d^-+#$1ib7(q=s66zj)z8)'
    else:
        raise ImproperlyConfigured('SECRET_KEY environment variable is required when DEBUG=False.')

_default_allowed_hosts = ['localhost', '127.0.0.1', 'testserver']
# Render otomatis meng-inject RENDER_EXTERNAL_HOSTNAME saat deploy
if os.environ.get('RENDER_EXTERNAL_HOSTNAME'):
    _default_allowed_hosts.append(os.environ['RENDER_EXTERNAL_HOSTNAME'])

ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get('DJANGO_ALLOWED_HOSTS', ','.join(_default_allowed_hosts)).split(',')
    if host.strip()
]

CSRF_TRUSTED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        'DJANGO_CSRF_TRUSTED_ORIGINS',
        'http://localhost:3000,http://127.0.0.1:3000',
    ).split(',')
    if origin.strip()
]

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.environ.get(
        'DJANGO_CORS_ALLOWED_ORIGINS',
        os.environ.get(
            'FRONTEND_BASE_URL',
            'http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173,http://127.0.0.1:5173',
        ),
    ).split(',')
    if origin.strip()
]

CORS_ALLOW_CREDENTIALS = True

# Saat cross-origin, browser hanya mengizinkan header "simple" secara default.
# Kita perlu expose X-CSRFToken (opsional sekarang karena CSRF di-exempt via middleware)
# dan whitelist header yang dikirim frontend agar preflight OPTIONS tidak diblokir.
CORS_EXPOSE_HEADERS = ['Content-Type', 'X-CSRFToken']

CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]

# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'anymail',
    'users',
    'membership',
    'event',
    'certification',
    'payment',
    'finance',
    'django_cleanup.apps.CleanupConfig',
]

MIDTRANS_SERVER_KEY = os.environ.get('MIDTRANS_SERVER_KEY', os.environ.get('SECRET', ''))
MIDTRANS_CLIENT_KEY = os.environ.get('MIDTRANS_CLIENT_KEY', os.environ.get('VITE_PUBLIC_CLIENT', ''))
MIDTRANS_IS_PRODUCTION = env_bool('MIDTRANS_IS_PRODUCTION', False)
FRONTEND_BASE_URL = os.environ.get('FRONTEND_BASE_URL', os.environ.get('VITE_FRONTEND_BASE_URL', 'http://localhost:3000'))

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'config.api_csrf_exempt.ApiCsrfExemptMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'users.middleware.BearerTokenAuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [os.path.join(BASE_DIR, 'templates')],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
                
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'


# Database
# https://docs.djangoproject.com/en/4.2/ref/settings/#databases

DATABASE_URL = os.environ.get('SUPABASE_DB_URL') or os.environ.get('DATABASE_URL')
if not DATABASE_URL:
    if DEBUG:
        DATABASE_URL = f"sqlite:///{BASE_DIR / 'dev.sqlite3'}"
    else:
        raise ValueError('SUPABASE_DB_URL or DATABASE_URL environment variable is required when DEBUG=False.')

if not os.environ.get('SUPABASE_STORAGE_URL') and DATABASE_URL.startswith(('postgres://', 'postgresql://')):
    import re
    match = re.search(r'postgres\.([a-z0-9]+)[:@]', DATABASE_URL)
    if match:
        project_ref = match.group(1)
        os.environ['SUPABASE_STORAGE_URL'] = f"https://{project_ref}.supabase.co"


DATABASES = {
    'default': dj_database_url.parse(
        DATABASE_URL,
        conn_max_age=600,
        conn_health_checks=True,
    )
}
CORS_ALLOW_ALL_ORIGINS = env_bool('DJANGO_CORS_ALLOW_ALL_ORIGINS', False)

CORS_ALLOW_CREDENTIALS = True

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]



LANGUAGE_CODE = 'id-id'

TIME_ZONE = 'Asia/Jakarta'

USE_I18N = True

USE_TZ = True


STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media')
USE_LOCAL_MEDIA_FILES = os.environ.get('USE_LOCAL_MEDIA_FILES', 'False').lower() == 'true'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
AUTH_USER_MODEL = 'users.CustomUser'


REMEMBER_ME_SESSION_AGE = int(os.environ.get('REMEMBER_ME_SESSION_AGE', 60 * 60 * 24 * 30))
AUTH_TOKEN_SESSION_AGE = int(os.environ.get('AUTH_TOKEN_SESSION_AGE', 60 * 60 * 12))
SESSION_COOKIE_AGE = REMEMBER_ME_SESSION_AGE
SESSION_SAVE_EVERY_REQUEST = True

# ---------------------------------------------------------------------------
# Cookie SameSite / Secure settings
# ---------------------------------------------------------------------------
_default_samesite = 'Lax' if DEBUG else 'None'
SESSION_COOKIE_SAMESITE = os.environ.get('SESSION_COOKIE_SAMESITE', _default_samesite)
CSRF_COOKIE_SAMESITE = os.environ.get('CSRF_COOKIE_SAMESITE', _default_samesite)
CSRF_COOKIE_HTTPONLY = False

SESSION_COOKIE_SECURE = env_bool('SESSION_COOKIE_SECURE', not DEBUG)
CSRF_COOKIE_SECURE = env_bool('CSRF_COOKIE_SECURE', not DEBUG)
SECURE_SSL_REDIRECT = env_bool('SECURE_SSL_REDIRECT', not DEBUG)
SECURE_HSTS_SECONDS = int(os.environ.get('SECURE_HSTS_SECONDS', 31536000 if not DEBUG else 0))
SECURE_HSTS_INCLUDE_SUBDOMAINS = env_bool('SECURE_HSTS_INCLUDE_SUBDOMAINS', not DEBUG)
SECURE_HSTS_PRELOAD = env_bool('SECURE_HSTS_PRELOAD', not DEBUG)
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

if DEBUG and not env_bool('EMAIL_USE_SMTP', False):
    EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
elif os.environ.get('BREVO_API_KEY'):
    EMAIL_BACKEND = 'anymail.backends.sendinblue.EmailBackend'
    ANYMAIL = {
        'SENDINBLUE_API_KEY': os.environ.get('BREVO_API_KEY'),
    }
    DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', 'noreply@mmi.com')
else:
    EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
    EMAIL_HOST = os.environ.get('EMAIL_HOST', 'smtp.gmail.com')
    EMAIL_PORT = int(os.environ.get('EMAIL_PORT', 587))
    EMAIL_USE_TLS = os.environ.get('EMAIL_USE_TLS', 'True').lower() == 'true'
    EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', '')
    EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
    DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', 'noreply@mmi.com')
    EMAIL_TIMEOUT = 10  

if os.environ.get('SUPABASE_STORAGE_URL') and os.environ.get('SUPABASE_SERVICE_ROLE_KEY'):
    STORAGES = {
        'default': {
            'BACKEND': 'config.supabase_storage.SupabaseStorage',
            'OPTIONS': {
                'bucket': os.environ.get('SUPABASE_STORAGE_BUCKET', 'dokumen'),
                'use_signed_urls': True,
                'signed_url_expires_in': int(os.environ.get('SUPABASE_STORAGE_SIGNED_URL_EXPIRES_IN', 86400)),
                'fallback_to_public_urls': True,
            },
        },
        'public_media': {
            'BACKEND': 'config.supabase_storage.SupabaseStorage',
            'OPTIONS': {
                'bucket': os.environ.get('SUPABASE_PUBLIC_BUCKET', 'gambar'),
                'use_signed_urls': False,
                'fallback_to_public_urls': True,
            },
        },
        'staticfiles': {
            'BACKEND': 'whitenoise.storage.CompressedManifestStaticFilesStorage',
        },
    }
else:
    STORAGES = {
        'default': {
            'BACKEND': 'django.core.files.storage.FileSystemStorage',
        },
    }

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'WARNING',
    },
    'loggers': {
        'django': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
        'django.request': {
            'handlers': ['console'],
            'level': 'ERROR',
            'propagate': False,
        },
    },
}

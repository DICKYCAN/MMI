
import os
from pathlib import Path

import dj_database_url
from dotenv import load_dotenv

load_dotenv()

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent


# Quick-start development settings - unsuitable for production
# See https://docs.djangoproject.com/en/4.2/howto/deployment/checklist/

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = os.environ.get('SECRET_KEY', 'django-insecure-x9gqg9&#s7)o61l7e)1_z%ps7om%d^-+#$1ib7(q=s66zj)z8)')

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = os.environ.get('DEBUG', 'True').lower() == 'true'

ALLOWED_HOSTS = [
    host.strip()
    for host in os.environ.get('DJANGO_ALLOWED_HOSTS', 'localhost,127.0.0.1,testserver').split(',')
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
        'http://localhost:3000,http://127.0.0.1:3000',
    ).split(',')
    if origin.strip()
]

CORS_ALLOW_CREDENTIALS = True

# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'corsheaders',
    'users',
    'membership',
    'event',
    'certification',
    'payment',
    'django_cleanup.apps.CleanupConfig',
]

MIDTRANS_SERVER_KEY = os.environ.get('MIDTRANS_SERVER_KEY', os.environ.get('SECRET', ''))
MIDTRANS_CLIENT_KEY = os.environ.get('MIDTRANS_CLIENT_KEY', os.environ.get('VITE_PUBLIC_CLIENT', ''))
MIDTRANS_IS_PRODUCTION = os.environ.get('MIDTRANS_IS_PRODUCTION', 'False').lower() == 'true'

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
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

SUPABASE_DB_URL = os.environ.get('SUPABASE_DB_URL')
if not SUPABASE_DB_URL:
    raise ValueError("SUPABASE_DB_URL environment variable is required to use Supabase.")

if not os.environ.get('SUPABASE_STORAGE_URL') and SUPABASE_DB_URL:
    import re
    match = re.search(r'postgres\.([a-z0-9]+)[:@]', SUPABASE_DB_URL)
    if match:
        project_ref = match.group(1)
        os.environ['SUPABASE_STORAGE_URL'] = f"https://{project_ref}.supabase.co"


DATABASES = {
    'default': dj_database_url.parse(
        SUPABASE_DB_URL,
        conn_max_age=600,
        conn_health_checks=True,
    )
}
CORS_ALLOW_ALL_ORIGINS = True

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
MEDIA_URL = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media')
USE_LOCAL_MEDIA_FILES = os.environ.get('USE_LOCAL_MEDIA_FILES', 'False').lower() == 'true'

DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'
AUTH_USER_MODEL = 'users.CustomUser'

REMEMBER_ME_SESSION_AGE = int(os.environ.get('REMEMBER_ME_SESSION_AGE', 60 * 60 * 24 * 30))
SESSION_COOKIE_AGE = REMEMBER_ME_SESSION_AGE
SESSION_SAVE_EVERY_REQUEST = True
SESSION_COOKIE_SAMESITE = 'Lax'
CSRF_COOKIE_SAMESITE = 'Lax'

if DEBUG:
    EMAIL_BACKEND = 'django.core.mail.backends.console.EmailBackend'
else:
    EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
    EMAIL_HOST = os.environ.get('EMAIL_HOST', 'smtp.gmail.com')
    EMAIL_PORT = int(os.environ.get('EMAIL_PORT', 587))
    EMAIL_USE_TLS = os.environ.get('EMAIL_USE_TLS', 'True').lower() == 'true'
    EMAIL_HOST_USER = os.environ.get('EMAIL_HOST_USER', '')
    EMAIL_HOST_PASSWORD = os.environ.get('EMAIL_HOST_PASSWORD', '')
    DEFAULT_FROM_EMAIL = os.environ.get('DEFAULT_FROM_EMAIL', 'noreply@mmi.com')

if os.environ.get('SUPABASE_STORAGE_URL') and os.environ.get('SUPABASE_SERVICE_ROLE_KEY'):
    STORAGES = {
        'default': {
            'BACKEND': 'config.supabase_storage.SupabaseStorage',
            'OPTIONS': {
                'bucket': os.environ.get('SUPABASE_STORAGE_BUCKET', 'dokumen'),
                'use_signed_urls': True,
                'signed_url_expires_in': int(os.environ.get('SUPABASE_STORAGE_SIGNED_URL_EXPIRES_IN', 86400)),
                'fallback_to_public_urls': False,
            },
        },
        'public_media': {
            'BACKEND': 'config.supabase_storage.SupabaseStorage',
            'OPTIONS': {
                'bucket': os.environ.get('SUPABASE_PUBLIC_BUCKET', 'gambar'),
                'use_signed_urls': False,
                'fallback_to_public_urls': False,
            },
        },
        'staticfiles': {
            'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage',
        },
    }

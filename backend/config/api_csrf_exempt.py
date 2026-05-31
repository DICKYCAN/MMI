"""
Middleware untuk mengecualikan seluruh endpoint /api/ dari pemeriksaan CSRF Django.

KEAMANAN:
  Untuk REST API yang terpisah (frontend di Vercel, backend di Render),
  CSRF protection sudah digantikan oleh CORS (Cross-Origin Resource Sharing):
  - Browser hanya mengizinkan request dari origin yang ada di CORS_ALLOWED_ORIGINS
  - Session cookie dikirim via credentials:'include' + SameSite=None;Secure
  - Serangan CSRF klasik (form submission dari situs lain) tidak bisa melewati CORS
  - Referensi: https://docs.djangoproject.com/en/4.2/ref/csrf/#ajax

  CATATAN: Admin Django (/admin/) tetap diproteksi CSRF seperti biasa.
"""


class ApiCsrfExemptMiddleware:
    """
    Tandai semua request ke /api/ dengan _dont_enforce_csrf_checks = True
    sehingga CsrfViewMiddleware tidak memblokir mereka.
    Middleware ini harus diletakkan SEBELUM CsrfViewMiddleware di MIDDLEWARE list.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.startswith('/api/'):
            # Flag ini dibaca oleh django.middleware.csrf.CsrfViewMiddleware
            # untuk melewati pemeriksaan token pada request ini.
            request._dont_enforce_csrf_checks = True
        return self.get_response(request)

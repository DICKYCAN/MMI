from django.conf import settings

from .tokens import get_user_from_auth_token


class BearerTokenAuthenticationMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if (
            request.path.startswith('/api/')
            and not request.user.is_authenticated
            and request.META.get('HTTP_AUTHORIZATION', '').startswith('Bearer ')
        ):
            token = request.META['HTTP_AUTHORIZATION'].split(' ', 1)[1].strip()
            user = get_user_from_auth_token(token, settings.REMEMBER_ME_SESSION_AGE)
            if user is not None:
                request.user = user

        return self.get_response(request)

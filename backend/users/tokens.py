import time

from django.contrib.auth import get_user_model
from django.core import signing


AUTH_TOKEN_SALT = 'users.auth-token'


def create_auth_token(user, max_age):
    return signing.dumps(
        {
            'uid': str(user.pk),
            'hash': user.get_session_auth_hash(),
            'exp': int(time.time()) + max_age,
        },
        salt=AUTH_TOKEN_SALT,
    )


def get_user_from_auth_token(token, max_age):
    try:
        payload = signing.loads(token, salt=AUTH_TOKEN_SALT, max_age=max_age)
    except signing.BadSignature:
        return None

    if int(payload.get('exp', 0)) < int(time.time()):
        return None

    user_model = get_user_model()
    try:
        user = user_model.objects.get(pk=payload.get('uid'), is_active=True)
    except user_model.DoesNotExist:
        return None

    if payload.get('hash') != user.get_session_auth_hash():
        return None

    return user

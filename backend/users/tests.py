import json
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.test import Client, TestCase


class AuthFlowTests(TestCase):
    def test_register_logs_user_in_and_exposes_session(self):
        response = self.client.post(
            '/api/auth/register/',
            data=json.dumps({
                'full_name': 'PRD User',
                'email': 'prd-user@example.com',
                'phone_number': '081234567890',
                'institution': 'MMI',
                'address': 'Jakarta',
                'password': 'Password12345!',
                'confirm_password': 'Password12345!',
                'remember_me': True,
            }),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 201)
        session_response = self.client.get('/api/auth/me/')
        self.assertTrue(session_response.json()['authenticated'])
        self.assertEqual(session_response.json()['user']['email'], 'prd-user@example.com')

    def test_login_rejects_invalid_password(self):
        user_model = get_user_model()
        user_model.objects.create_user(
            email='login-user@example.com',
            username='login_user',
            full_name='Login User',
            password='Password12345!',
        )

        response = self.client.post(
            '/api/auth/login/',
            data=json.dumps({
                'email': 'login-user@example.com',
                'password': 'wrong-password',
            }),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('errors', response.json())

    def test_login_token_authenticates_without_session_cookie(self):
        user_model = get_user_model()
        user_model.objects.create_user(
            email='token-user@example.com',
            username='token_user',
            full_name='Token User',
            password='Password12345!',
        )

        response = self.client.post(
            '/api/auth/login/',
            data=json.dumps({
                'email': 'token-user@example.com',
                'password': 'Password12345!',
            }),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 200)
        token = response.json()['authToken']
        fresh_client = Client(HTTP_AUTHORIZATION=f'Bearer {token}')

        profile_response = fresh_client.get('/api/auth/profile/')

        self.assertEqual(profile_response.status_code, 200)
        self.assertEqual(profile_response.json()['user']['email'], 'token-user@example.com')

    def test_profile_requires_authenticated_user(self):
        response = self.client.patch(
            '/api/auth/profile/',
            data=json.dumps({'full_name': 'Unauthorized'}),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 401)

    @patch('payment.views.sync_pending_payments_for_user')
    def test_session_and_profile_reads_do_not_sync_payment_status(self, mocked_sync):
        user_model = get_user_model()
        user = user_model.objects.create_user(
            email='fast-session@example.com',
            username='fast_session',
            full_name='Fast Session',
            password='Password12345!',
        )
        self.client.force_login(user)

        me_response = self.client.get('/api/auth/me/')
        profile_response = self.client.get('/api/auth/profile/')

        self.assertEqual(me_response.status_code, 200)
        self.assertEqual(profile_response.status_code, 200)
        mocked_sync.assert_not_called()

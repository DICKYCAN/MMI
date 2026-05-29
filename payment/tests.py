import hashlib
import json

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.utils import timezone

from event.models import Event, Registration
from finance.models import FinancialTransaction

from .models import Payment


@override_settings(MIDTRANS_SERVER_KEY='midtrans-test-key')
class PaymentNotificationTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(
            email='payment-user@example.com',
            username='payment_user',
            full_name='Payment User',
            password='Password12345!',
        )
        self.event = Event.objects.create(
            event_name='PRD Payment Event',
            event_date=timezone.now() + timezone.timedelta(days=7),
            member_price=10000,
            nonmember_price=20000,
        )
        self.registration = Registration.objects.create(
            id_event=self.event,
            id_user=self.user,
            paid=False,
        )
        self.payment = Payment.objects.create(
            order_id='MMI-EVT-TEST',
            id_user=self.user,
            payment_category=Payment.PaymentType.EVENT,
            gross_amount=20000,
            id_registration=self.registration,
        )

    def signed_payload(self, signature_key=None, **overrides):
        payload = {
            'order_id': self.payment.order_id,
            'status_code': '200',
            'gross_amount': '20000.00',
            'transaction_status': Payment.Status.SETTLEMENT,
            'payment_type': 'bank_transfer',
            'transaction_id': 'midtrans-transaction-id',
        }
        payload.update(overrides)
        payload['signature_key'] = signature_key or hashlib.sha512(
            f"{payload['order_id']}{payload['status_code']}{payload['gross_amount']}midtrans-test-key".encode()
        ).hexdigest()
        return payload

    def test_notification_rejects_invalid_signature(self):
        payload = self.signed_payload(signature_key='invalid-signature')

        response = self.client.post(
            '/api/payment/notification/',
            data=json.dumps(payload),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 403)
        self.payment.refresh_from_db()
        self.registration.refresh_from_db()
        self.assertEqual(self.payment.transaction_status, Payment.Status.PENDING)
        self.assertFalse(self.registration.paid)

    def test_success_notification_marks_event_registration_paid_and_syncs_finance(self):
        response = self.client.post(
            '/api/payment/notification/',
            data=json.dumps(self.signed_payload()),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 200)
        self.payment.refresh_from_db()
        self.registration.refresh_from_db()
        self.assertEqual(self.payment.transaction_status, Payment.Status.SETTLEMENT)
        self.assertTrue(self.registration.paid)
        self.assertTrue(
            FinancialTransaction.objects.filter(
                source=FinancialTransaction.Source.EVENT_PAYMENT,
                reference_id=str(self.payment.id_payment),
                amount=20000,
            ).exists()
        )

import hashlib
import json

from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from django.utils import timezone

from certification.models import Certification, Registration as CertificationRegistration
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
            gross_amount=24450,
            id_registration=self.registration,
        )
        self.cert_program = Certification.objects.create(
            title='Skema Metrologi',
            description='Sertifikasi personel metrologi',
            member_price=15000,
            nonmember_price=30000,
            estimated_cost=30000,
        )
        self.cert_registration = CertificationRegistration.objects.create(
            id_user=self.user,
            id_program=self.cert_program,
            paid=False,
            payment_status='waiting_payment',
        )
        self.cert_payment = Payment.objects.create(
            order_id='MMI-CERT-TEST',
            id_user=self.user,
            payment_category=Payment.PaymentType.CERTIFICATION,
            gross_amount=34450,
            id_certification_registration=self.cert_registration,
        )

    def signed_payload(self, signature_key=None, payment=None, gross_amount='24450.00', **overrides):
        payment = payment or self.payment
        payload = {
            'order_id': payment.order_id,
            'status_code': '200',
            'gross_amount': gross_amount,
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
                amount=24450,
            ).exists()
        )

    def test_success_notification_marks_certification_paid_and_syncs_finance(self):
        response = self.client.post(
            '/api/payment/notification/',
            data=json.dumps(self.signed_payload(payment=self.cert_payment, gross_amount='34450.00')),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 200)
        self.cert_payment.refresh_from_db()
        self.cert_registration.refresh_from_db()
        self.assertEqual(self.cert_payment.transaction_status, Payment.Status.SETTLEMENT)
        self.assertTrue(self.cert_registration.paid)
        self.assertEqual(self.cert_registration.payment_status, 'paid')
        self.assertEqual(self.cert_registration.transaction_id, 'midtrans-transaction-id')
        self.assertTrue(
            FinancialTransaction.objects.filter(
                source=FinancialTransaction.Source.CERTIFICATION_PAYMENT,
                reference_id=str(self.cert_payment.id_payment),
                amount=34450,
            ).exists()
        )

    def test_expired_certification_payment_deletes_registration_from_history(self):
        response = self.client.post(
            '/api/payment/notification/',
            data=json.dumps(self.signed_payload(
                payment=self.cert_payment,
                gross_amount='34450.00',
                transaction_status=Payment.Status.EXPIRE,
                status_code='201',
            )),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 200)
        self.cert_payment.refresh_from_db()
        self.assertEqual(self.cert_payment.transaction_status, Payment.Status.CANCEL)
        self.assertFalse(
            CertificationRegistration.objects.filter(
                id_pendaftaran=self.cert_registration.id_pendaftaran,
            ).exists()
        )

        self.client.force_login(self.user)
        history_response = self.client.get('/api/certification/my/')

        self.assertEqual(history_response.status_code, 200)
        self.assertEqual(history_response.json(), [])

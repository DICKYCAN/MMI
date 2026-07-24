from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from event.models import Event, Registration as EventRegistration
from membership.models import MembershipPlan


class DeployPermissionTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.user = user_model.objects.create_user(
            email='member@example.com',
            username='member',
            full_name='Member User',
            password='Password12345',
        )
        self.staff = user_model.objects.create_user(
            email='staff@example.com',
            username='staff',
            full_name='Staff User',
            password='Password12345',
            is_staff=True,
        )
        self.event = Event.objects.create(
            event_name='Deploy Review Event',
            event_date=timezone.now() + timezone.timedelta(days=7),
            member_price=10000,
            nonmember_price=20000,
        )
        self.plan = MembershipPlan.objects.create(
            plan_name='Deploy Review Plan',
            price=100000,
            duration_days=12,
        )

    def test_event_management_requires_staff(self):
        self.client.force_login(self.user)

        create_response = self.client.post('/api/events/', {
            'event_name': 'Unauthorized Event',
            'event_date': timezone.now().isoformat(),
            'member_price': '1',
            'nonmember_price': '1',
        })
        participants_response = self.client.get('/api/events/participants/')
        update_response = self.client.post(
            f'/api/events/{self.event.id_event}/',
            {'event_name': 'Changed'},
        )

        self.assertEqual(create_response.status_code, 403)
        self.assertEqual(participants_response.status_code, 403)
        self.assertEqual(update_response.status_code, 403)

    def test_event_registration_cannot_spoof_paid_status(self):
        self.client.force_login(self.user)

        response = self.client.post(
            f'/api/events/register/{self.event.id_event}/',
            {'paid': 'true'},
        )

        self.assertEqual(response.status_code, 201)
        registration = EventRegistration.objects.get(id_user=self.user, id_event=self.event)
        self.assertFalse(registration.paid)

    def test_membership_admin_endpoints_require_staff(self):
        self.client.force_login(self.user)

        all_response = self.client.get('/api/membership/all/')
        update_response = self.client.put(
            '/api/membership/plans/',
            data={
                'id': str(self.plan.id_plan),
                'name': 'Changed',
                'price': '1',
                'duration': '2',
            },
            content_type='application/json',
        )

        self.assertEqual(all_response.status_code, 403)
        self.assertEqual(update_response.status_code, 403)

    def test_certification_admin_endpoints_require_staff(self):
        self.client.force_login(self.user)

        list_response = self.client.get('/api/certification/admin/pendaftaran/')
        create_response = self.client.post('/api/certification/programs/create/', {
            'title': 'Unauthorized Program',
            'description': 'Should not be created',
        })

        self.assertEqual(list_response.status_code, 403)
        self.assertEqual(create_response.status_code, 403)

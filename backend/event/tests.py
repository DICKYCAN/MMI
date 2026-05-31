from config.test_storage import MemoryFileStorage
from django.core.files.storage import storages
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.utils import timezone

from .models import Event


@override_settings(
    STORAGES={
        'default': {'BACKEND': 'config.test_storage.MemoryFileStorage'},
        'public_media': {'BACKEND': 'config.test_storage.MemoryFileStorage'},
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    }
)
class EventImageStorageTests(TestCase):
    def setUp(self):
        super().setUp()
        MemoryFileStorage.clear()
        Event._meta.get_field('event_img').storage = storages['public_media']

    def tearDown(self):
        MemoryFileStorage.clear()
        super().tearDown()

    def test_event_image_uses_structured_path_and_deletes_previous_file(self):
        event = Event.objects.create(
            event_name='MMI Summit',
            event_date=timezone.now(),
            member_price=0,
            nonmember_price=0,
        )

        event.event_img = SimpleUploadedFile('poster.png', b'first-image', content_type='image/png')
        event.save()

        first_name = event.event_img.name

        self.assertTrue(first_name.startswith(f'events/images/{event.id_event}/'))
        self.assertTrue(event.event_img.storage.exists(first_name))

        event.event_img = SimpleUploadedFile('poster-updated.jpg', b'second-image', content_type='image/jpeg')
        event.save()

        event.refresh_from_db()
        self.assertFalse(event.event_img.storage.exists(first_name))
        self.assertTrue(event.event_img.storage.exists(event.event_img.name))

    def test_event_image_deletes_when_event_is_deleted(self):
        event = Event.objects.create(
            event_name='MMI Meetup',
            event_date=timezone.now(),
            member_price=0,
            nonmember_price=0,
        )
        event.event_img = SimpleUploadedFile('poster.png', b'image-data', content_type='image/png')
        event.save()

        image_name = event.event_img.name
        event.delete()

        self.assertFalse(MemoryFileStorage().exists(image_name))

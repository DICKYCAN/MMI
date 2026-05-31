from config.test_storage import MemoryFileStorage
from django.core.files.storage import storages
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from .models import Certification


@override_settings(
    STORAGES={
        'default': {'BACKEND': 'config.test_storage.MemoryFileStorage'},
        'public_media': {'BACKEND': 'config.test_storage.MemoryFileStorage'},
        'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
    }
)
class CertificationCoverStorageTests(TestCase):
    def setUp(self):
        super().setUp()
        MemoryFileStorage.clear()
        Certification._meta.get_field('cover_image').storage = storages['public_media']

    def tearDown(self):
        MemoryFileStorage.clear()
        super().tearDown()

    def test_cover_image_uses_structured_path_and_deletes_previous_file(self):
        program = Certification.objects.create(
            title='Sertifikasi Auditor',
            description='Skema auditor.',
        )

        program.cover_image = SimpleUploadedFile('cover.png', b'cover-one', content_type='image/png')
        program.save()

        first_name = program.cover_image.name

        self.assertTrue(first_name.startswith(f'certification/programs/{program.id_program}/covers/'))
        self.assertTrue(program.cover_image.storage.exists(first_name))

        program.cover_image = SimpleUploadedFile('cover-2.jpg', b'cover-two', content_type='image/jpeg')
        program.save()

        program.refresh_from_db()
        self.assertFalse(program.cover_image.storage.exists(first_name))
        self.assertTrue(program.cover_image.storage.exists(program.cover_image.name))

    def test_cover_image_deletes_when_program_is_deleted(self):
        program = Certification.objects.create(
            title='Sertifikasi Lead Assessor',
            description='Skema lead assessor.',
        )
        program.cover_image = SimpleUploadedFile('cover.png', b'cover-file', content_type='image/png')
        program.save()

        image_name = program.cover_image.name
        program.delete()

        self.assertFalse(MemoryFileStorage().exists(image_name))

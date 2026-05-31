import json
import os
from unittest.mock import Mock, patch
from urllib.error import URLError

from django.test import SimpleTestCase

from .supabase_storage import SupabaseStorage


class SupabaseStorageUrlTests(SimpleTestCase):
    def setUp(self):
        super().setUp()
        self.environment = patch.dict(
            os.environ,
            {
                'SUPABASE_STORAGE_URL': 'https://example-project.supabase.co',
                'SUPABASE_STORAGE_BUCKET': 'dokumen',
                'SUPABASE_SERVICE_ROLE_KEY': 'service-role-key',
                'SUPABASE_STORAGE_USE_SIGNED_URLS': 'true',
                'SUPABASE_STORAGE_SIGNED_URL_EXPIRES_IN': '7200',
            },
            clear=False,
        )
        self.environment.start()

    def tearDown(self):
        self.environment.stop()
        super().tearDown()

    @patch('config.supabase_storage.urlopen')
    def test_url_returns_absolute_signed_url_from_relative_response(self, mocked_urlopen):
        mocked_urlopen.return_value = Mock(
            read=Mock(return_value=json.dumps({
                'signedURL': '/object/sign/dokumen/events/images/1/file.png?token=test-token',
            }).encode('utf-8'))
        )

        storage = SupabaseStorage()
        url = storage.url('events/images/1/file.png')

        self.assertEqual(
            url,
            'https://example-project.supabase.co/storage/v1/object/sign/dokumen/events/images/1/file.png?token=test-token',
        )

    def test_url_uses_public_endpoint_when_signed_urls_are_disabled(self):
        with patch.dict(os.environ, {'SUPABASE_STORAGE_USE_SIGNED_URLS': 'false'}, clear=False):
            storage = SupabaseStorage()
            url = storage.url('events/images/1/file.png')

        self.assertEqual(
            url,
            'https://example-project.supabase.co/storage/v1/object/public/dokumen/events/images/1/file.png',
        )

    @patch('config.supabase_storage.urlopen', side_effect=URLError('connection refused'))
    def test_url_falls_back_to_public_url_when_signed_request_fails(self, mocked_urlopen):
        storage = SupabaseStorage()
        url = storage.url('events/images/1/file.png')

        self.assertEqual(
            url,
            'https://example-project.supabase.co/storage/v1/object/public/dokumen/events/images/1/file.png',
        )
        mocked_urlopen.assert_called_once()

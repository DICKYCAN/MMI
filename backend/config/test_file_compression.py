import io
from PIL import Image
from django.test import SimpleTestCase
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.exceptions import ValidationError
from config.file_compression import compress_and_validate_file

class FileCompressionTests(SimpleTestCase):
    def test_non_image_file_under_limit_passes(self):
        uploaded_file = SimpleUploadedFile('document.pdf', b'A' * 1000, content_type='application/pdf')
        result = compress_and_validate_file(uploaded_file)
        self.assertEqual(result.size, 1000)
        self.assertEqual(result.name, 'document.pdf')

    def test_non_image_file_over_limit_fails(self):
        # 3.1 MB PDF file
        uploaded_file = SimpleUploadedFile('document.pdf', b'A' * (3 * 1024 * 1024 + 100000), content_type='application/pdf')
        with self.assertRaises(ValidationError):
            compress_and_validate_file(uploaded_file)

    def test_image_compression_optimizes_size(self):
        # Create a red 500x500 PNG image in memory
        img_io = io.BytesIO()
        img = Image.new('RGB', (500, 500), color='red')
        img.save(img_io, format='JPEG', quality=100)
        img_io.seek(0)
        
        raw_data = img_io.read()
        uploaded_file = SimpleUploadedFile('photo.jpg', raw_data, content_type='image/jpeg')
        
        result = compress_and_validate_file(uploaded_file)
        # Verify it remains a jpeg/jpg and is returned as InMemoryUploadedFile
        self.assertTrue(result.name.endswith('.jpg') or result.name.endswith('.jpeg'))
        # The optimized size should be smaller or equal
        self.assertLessEqual(result.size, len(raw_data))

    def test_transparent_png_kept_as_png(self):
        # Create a transparent 100x100 PNG image
        img_io = io.BytesIO()
        img = Image.new('RGBA', (100, 100), color=(255, 0, 0, 128))
        img.save(img_io, format='PNG')
        img_io.seek(0)
        
        raw_data = img_io.read()
        uploaded_file = SimpleUploadedFile('transparent.png', raw_data, content_type='image/png')
        
        result = compress_and_validate_file(uploaded_file)
        self.assertTrue(result.name.endswith('.png'))

    def test_non_transparent_png_converted_to_jpg(self):
        # Create a non-transparent 100x100 RGB PNG image
        img_io = io.BytesIO()
        img = Image.new('RGB', (100, 100), color=(255, 0, 0))
        img.save(img_io, format='PNG')
        img_io.seek(0)
        
        raw_data = img_io.read()
        uploaded_file = SimpleUploadedFile('solid.png', raw_data, content_type='image/png')
        
        result = compress_and_validate_file(uploaded_file)
        self.assertTrue(result.name.endswith('.jpg'))

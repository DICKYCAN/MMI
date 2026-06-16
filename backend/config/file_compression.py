import io
import os
import logging
from PIL import Image
from django.core.files.uploadedfile import InMemoryUploadedFile
from django.core.exceptions import ValidationError

logger = logging.getLogger(__name__)

MAX_FILE_SIZE_BYTES = 3 * 1024 * 1024  # 3 MB

def compress_and_validate_file(uploaded_file, max_size_bytes=MAX_FILE_SIZE_BYTES):
    """
    Validates file size (max 3 MB) and compresses it if it is an image.
    If the file size after compression (or for non-image files) exceeds 3 MB,
    raises a ValidationError.
    """
    if not uploaded_file:
        return uploaded_file

    filename, ext = os.path.splitext(uploaded_file.name)
    ext = ext.lower()

    # Image extensions supported for compression
    image_extensions = {'.jpg', '.jpeg', '.png', '.webp'}

    if ext in image_extensions:
        try:
            # Open image using PIL
            img = Image.open(uploaded_file)
            img_format = img.format if img.format else 'JPEG'
            
            # 1. Resize if image is excessively large (max 1600px on the longest side)
            # This retains excellent clarity while massively reducing size.
            max_dimension = 1600
            width, height = img.size
            if width > max_dimension or height > max_dimension:
                if width > height:
                    new_width = max_dimension
                    new_height = int((height / width) * max_dimension)
                else:
                    new_height = max_dimension
                    new_width = int((width / height) * max_dimension)
                
                try:
                    resampling_method = Image.Resampling.LANCZOS
                except AttributeError:
                    resampling_method = Image.ANTIALIAS
                img = img.resize((new_width, new_height), resampling_method)

            # 2. Compress image using appropriate format & quality
            buffer = io.BytesIO()
            save_format = img_format
            mime_type = uploaded_file.content_type

            # If it's PNG and does not have transparency, convert to JPEG for better compression
            if img_format == 'PNG':
                if img.mode in ('RGBA', 'LA') or (hasattr(img, 'info') and 'transparency' in img.info):
                    # Save transparent PNG with optimization
                    img.save(buffer, format='PNG', optimize=True)
                else:
                    # Convert to JPEG for standard non-transparent image
                    img = img.convert('RGB')
                    img.save(buffer, format='JPEG', quality=80, optimize=True)
                    save_format = 'JPEG'
                    mime_type = 'image/jpeg'
                    uploaded_file.name = f"{filename}.jpg"
            elif img_format in ('JPEG', 'JPG'):
                img.save(buffer, format='JPEG', quality=80, optimize=True)
            elif img_format == 'WEBP':
                img.save(buffer, format='WEBP', quality=80)
            else:
                img.save(buffer, format=save_format)

            buffer.seek(0)
            new_size = buffer.getbuffer().nbytes

            # If the compressed file is indeed smaller, use it
            if new_size < uploaded_file.size:
                uploaded_file = InMemoryUploadedFile(
                    buffer,
                    uploaded_file.field_name,
                    uploaded_file.name,
                    mime_type,
                    new_size,
                    uploaded_file.charset
                )
        except Exception as e:
            logger.warning("Failed to compress image %s: %s", uploaded_file.name, e)
            # Fallback to original file if compression fails

    # 3. Enforce the 3 MB limit
    if uploaded_file.size > max_size_bytes:
        raise ValidationError(
            f"Ukuran file '{uploaded_file.name}' melebihi batas maksimal 3 MB "
            f"(Ukuran saat ini: {uploaded_file.size / (1024 * 1024):.2f} MB)."
        )

    return uploaded_file

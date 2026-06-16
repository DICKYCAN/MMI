import logging
from django.db import models
from django.db.models.signals import post_save, pre_delete, pre_save
from django.dispatch import receiver

logger = logging.getLogger(__name__)

def delete_file_from_storage(file_field):
    if not file_field:
        return
    try:
        storage = file_field.storage
        name = file_field.name
        if name:
            storage.delete(name)
            logger.info("Successfully deleted file '%s' from storage.", name)
    except Exception as e:
        logger.warning("Failed to delete file '%s' from storage: %s", getattr(file_field, 'name', ''), e)

@receiver(pre_delete)
def auto_delete_files_on_delete(sender, instance, **kwargs):
    """
    Deletes files from storage when the corresponding model instance is deleted.
    """
    for field in instance._meta.fields:
        if isinstance(field, (models.FileField, models.ImageField)):
            file_field = getattr(instance, field.name)
            if file_field:
                delete_file_from_storage(file_field)

@receiver(pre_save)
def auto_delete_files_on_change(sender, instance, **kwargs):
    """
    Deletes old files from storage when a file field is updated with a new file.
    """
    if not instance.pk:
        return
    
    try:
        old_instance = sender.objects.get(pk=instance.pk)
    except sender.DoesNotExist:
        return

    for field in instance._meta.fields:
        if isinstance(field, (models.FileField, models.ImageField)):
            old_file = getattr(old_instance, field.name)
            new_file = getattr(instance, field.name)
            
            # If the file has changed and old file exists, delete the old file
            if old_file and old_file != new_file:
                delete_file_from_storage(old_file)


# ── Legacy Member Auto-Linking ─────────────────────────────────────

from .models import CustomUser  # noqa: E402


@receiver(post_save, sender=CustomUser)
def link_legacy_member_on_register(sender, instance, created, **kwargs):
    """
    Saat user baru pertama kali dibuat, cari data legacy yang cocok
    dan terapkan masa berlakunya sebagai Membership.
    Hanya berjalan sekali (created=True).

    Error legacy tidak menggagalkan proses registrasi —
    hanya dicatat di log.
    """
    if not created:
        return

    from membership.utils import find_legacy_member, apply_legacy_membership

    try:
        legacy = find_legacy_member(
            email     = instance.email or '',
            phone     = instance.phone_number or '',
            full_name = instance.full_name or '',
        )
        if legacy:
            apply_legacy_membership(instance, legacy)
    except Exception:
        logger.exception(
            'Gagal menerapkan legacy membership untuk user=%s',
            instance.email,
        )

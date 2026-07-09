from django.db.models.signals import pre_delete, pre_save
from django.dispatch import receiver

from config.storage_cleanup import delete_file_from_storage

from .models import Certification


@receiver(pre_save, sender=Certification)
def delete_previous_cover_on_change(sender, instance, **kwargs):
    if not instance.pk:
        return

    try:
        previous = sender.objects.only('cover_image').get(pk=instance.pk)
    except sender.DoesNotExist:
        return

    if previous.cover_image and previous.cover_image != instance.cover_image:
        delete_file_from_storage(previous.cover_image, label='certification cover image')


@receiver(pre_delete, sender=Certification)
def delete_cover_on_delete(sender, instance, **kwargs):
    if instance.cover_image:
        delete_file_from_storage(instance.cover_image, label='certification cover image')

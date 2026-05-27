from django.db.models.signals import pre_delete, pre_save
from django.dispatch import receiver

from config.storage_cleanup import delete_file_from_storage

from .models import Event


@receiver(pre_save, sender=Event)
def delete_previous_event_image_on_change(sender, instance, **kwargs):
    if not instance.pk:
        return

    try:
        previous = sender.objects.only('event_img').get(pk=instance.pk)
    except sender.DoesNotExist:
        return

    if previous.event_img and previous.event_img != instance.event_img:
        delete_file_from_storage(previous.event_img, label='event image')


@receiver(pre_delete, sender=Event)
def delete_event_image_on_delete(sender, instance, **kwargs):
    if instance.event_img:
        delete_file_from_storage(instance.event_img, label='event image')

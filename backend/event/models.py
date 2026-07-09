# Create your models here.
from django.db import models
from django.conf import settings

from config.media_paths import event_image_upload_to
from config.supabase_storage import get_public_media_storage

class Event(models.Model):
    id_event = models.AutoField(primary_key=True)
    event_name = models.CharField(max_length=255)
    event_date = models.DateTimeField()
    description = models.TextField(blank=True, null=True)
    member_price = models.DecimalField(max_digits=20, decimal_places=2)
    nonmember_price = models.DecimalField(max_digits=20, decimal_places=2)
    event_img = models.ImageField(upload_to=event_image_upload_to, storage=get_public_media_storage, blank=True, null=True)
    certificate_link = models.URLField(blank=True, null=True)
    location_link = models.URLField(blank=True, null=True ) 
    location = models.CharField(max_length=255, blank=True, null=True)
    category = models.CharField(max_length=255, blank=True, null=True)

    def __str__(self):
        return self.event_name

class Registration(models.Model):
    id_event_registration = models.AutoField(primary_key=True)
    id_event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name='registrations')
    id_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='event_registrations')
    is_attended = models.BooleanField(default=False)  
    registered_at = models.DateTimeField(auto_now_add=True)
    paid = models.BooleanField(default=False)

    def __str__(self):
        return f"{self.id_user} - {self.id_event}"

  
    


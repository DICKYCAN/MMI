import uuid
from django.db import models
from django.conf import settings
from django.utils import timezone

class MembershipPlan(models.Model):
    id_plan = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    plan_name = models.CharField(max_length=100)
    price = models.PositiveIntegerField()
    duration_days = models.PositiveSmallIntegerField('duration_months', default=12)

    @property
    def duration_months(self):
        return self.duration_days

    def __str__(self):
        return f"{self.plan_name} - Rp{self.price}"

class Membership(models.Model):
    id_membership = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    id_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='memberships')
    id_plan = models.ForeignKey(MembershipPlan, on_delete=models.PROTECT)
    status = models.BooleanField(default=False)
    start_date = models.DateTimeField(null=True, blank=True)
    expiry_date = models.DateTimeField(null=True, blank=True)

    @property
    def is_expired(self):
        return self.expiry_date is not None and self.expiry_date <= timezone.now()

    @property
    def is_active_now(self):
        return bool(self.status and not self.is_expired)

    def sync_status(self, save=True):
        if self.status and self.is_expired:
            self.status = False
            if save and self.pk:
                self.save(update_fields=['status'])
        return self.status

    def __str__(self):
        return f"{self.id_user.display_name} - {'Aktif' if self.status else 'Nonaktif'}"

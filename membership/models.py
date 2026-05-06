import uuid
from django.db import models
from django.conf import settings

class MembershipPlan(models.Model):
    id_plan = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    plan_name = models.CharField(max_length=100)
    price = models.PositiveIntegerField()
    duration_days = models.PositiveSmallIntegerField(default=30)

    def __str__(self):
        return f"{self.plan_name} - Rp{self.price}"

class Membership(models.Model):
    id_membership = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    id_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='memberships')
    id_plan = models.ForeignKey(MembershipPlan, on_delete=models.PROTECT)
    status = models.BooleanField(default=False)
    start_date = models.DateTimeField(null=True, blank=True)
    expiry_date = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.id_user.display_name} - {'Aktif' if self.status else 'Nonaktif'}"

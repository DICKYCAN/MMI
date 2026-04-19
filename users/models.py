import hashlib
import secrets
import uuid
from datetime import timedelta

from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


class CustomUser(AbstractUser):
    id_user = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    full_name = models.CharField(max_length=255)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=20, blank=True, null=True)
    institution = models.CharField(max_length=255, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    recovery_code_hash = models.CharField(max_length=64, blank=True)
    recovery_code_expires_at = models.DateTimeField(blank=True, null=True)

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['username', 'full_name']

    @property
    def display_name(self):
        return self.full_name or self.get_full_name() or self.username or self.email

    @classmethod
    def generate_unique_username(cls, email):
        base = slugify((email or 'mmi-user').split('@')[0]).replace('-', '_') or 'mmi_user'
        base = base[:140]
        candidate = base
        counter = 1
        while cls.objects.filter(username=candidate).exists():
            suffix = f'_{counter}'
            candidate = f"{base[:150 - len(suffix)]}{suffix}"
            counter += 1
        return candidate

    def issue_recovery_code(self, ttl_minutes=15):
        raw_code = f"{secrets.randbelow(1_000_000):06d}"
        self.recovery_code_hash = hashlib.sha256(raw_code.encode('utf-8')).hexdigest()
        self.recovery_code_expires_at = timezone.now() + timedelta(minutes=ttl_minutes)
        return raw_code

    def verify_recovery_code(self, raw_code):
        if not raw_code or not self.recovery_code_hash or not self.recovery_code_expires_at:
            return False
        if self.recovery_code_expires_at <= timezone.now():
            return False
        expected_hash = hashlib.sha256(raw_code.strip().encode('utf-8')).hexdigest()
        return secrets.compare_digest(self.recovery_code_hash, expected_hash)

    def clear_recovery_code(self):
        self.recovery_code_hash = ''
        self.recovery_code_expires_at = None

    def save(self, *args, **kwargs):
        if self.email:
            self.email = self.__class__.objects.normalize_email(self.email).lower()
        if not self.username and self.email:
            self.username = self.generate_unique_username(self.email)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.email

class MembershipPlan(models.Model):
    id_plan = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    plan_name = models.CharField(max_length=100)
    price = models.PositiveIntegerField()
    duration_days = models.PositiveSmallIntegerField(default=30)

    def __str__(self):
        return f"{self.plan_name} - Rp{self.price}"

class Membership(models.Model):
    id_membership = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    id_user = models.ForeignKey(CustomUser, on_delete=models.CASCADE, related_name='memberships')
    id_plan = models.ForeignKey(MembershipPlan, on_delete=models.PROTECT)
    status = models.BooleanField(default=False)
    start_date = models.DateTimeField(null=True, blank=True)
    expiry_date = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"{self.id_user.display_name} - {'Aktif' if self.status else 'Nonaktif'}"

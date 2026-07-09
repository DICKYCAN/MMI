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


class LegacyMember(models.Model):
    """
    Shadow table untuk data backup anggota lama sebelum sistem baru.
    Digunakan untuk auto-lookup masa berlaku saat user mendaftar akun baru.
    """
    SOURCE_CHOICES = [
        ('email',     'Data Email'),
        ('non_email', 'Data Non-Email'),
    ]

    # ── Identitas ──────────────────────────────────────────────────
    full_name    = models.CharField(max_length=255)
    email        = models.EmailField(null=True, blank=True, db_index=True)
    phone_number = models.CharField(max_length=20, null=True, blank=True, db_index=True)
    institution  = models.CharField(max_length=255, null=True, blank=True)
    address      = models.TextField(null=True, blank=True)
    birth_date   = models.DateField(null=True, blank=True)

    # ── Masa berlaku dari data lama ────────────────────────────────
    legacy_expiry_date = models.DateTimeField(null=True, blank=True)

    # ── Status klaim ───────────────────────────────────────────────
    claimed_by = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='legacy_member',
    )
    claimed_at = models.DateTimeField(null=True, blank=True)

    # ── Metadata ───────────────────────────────────────────────────
    source     = models.CharField(max_length=10, choices=SOURCE_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name        = 'Legacy Member'
        verbose_name_plural = 'Legacy Members'
        indexes = [
            models.Index(fields=['email']),
            models.Index(fields=['phone_number']),
        ]

    def __str__(self):
        identifier = self.email or self.phone_number or '-'
        return f"{self.full_name} ({identifier})"

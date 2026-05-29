import uuid

from django.db import models
from django.conf import settings


class Payment(models.Model):
    """
    Bridge between Midtrans transactions and internal models (Membership / Event Registration).
    order_id follows pattern: MMI-MBR-{short_uuid} or MMI-EVT-{short_uuid}
    to make it easy to trace in Midtrans dashboard.
    """

    class PaymentType(models.TextChoices):
        MEMBERSHIP = 'membership', 'Membership'
        EVENT = 'event', 'Event Registration'
        CERTIFICATION = 'certification', 'Certification Registration'

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        SETTLEMENT = 'settlement', 'Settlement'
        CAPTURE = 'capture', 'Capture'
        DENY = 'deny', 'Deny'
        CANCEL = 'cancel', 'Cancel'
        EXPIRE = 'expire', 'Expire'
        REFUND = 'refund', 'Refund'

    id_payment = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order_id = models.CharField(max_length=100, unique=True)
    id_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payments',
    )

    payment_category = models.CharField(max_length=20, choices=PaymentType.choices)
    gross_amount = models.PositiveIntegerField()

    # Nullable FK – only one should be set per payment
    id_membership = models.ForeignKey(
        'membership.Membership',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments',
    )
    id_registration = models.ForeignKey(
        'event.Registration',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments',
    )
    id_certification_registration = models.ForeignKey(
        'certification.Registration',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='payments',
    )

    # Midtrans response data
    snap_token = models.CharField(max_length=255, blank=True)
    snap_redirect_url = models.URLField(blank=True)
    midtrans_transaction_id = models.CharField(max_length=255, blank=True)
    payment_method = models.CharField(max_length=50, blank=True)
    transaction_status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.order_id} — {self.transaction_status}"

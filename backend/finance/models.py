import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q


class FinancialAccount(models.Model):
    class AccountType(models.TextChoices):
        REVENUE = 'revenue', 'Pendapatan'
        EXPENSE = 'expense', 'Beban'
        ASSET = 'asset', 'Aset'
        LIABILITY = 'liability', 'Liabilitas'
        EQUITY = 'equity', 'Ekuitas'

    code = models.CharField(max_length=10, unique=True)
    name = models.CharField(max_length=255)
    account_type = models.CharField(max_length=20, choices=AccountType.choices)
    parent = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='children',
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ['code']

    def __str__(self):
        return f'{self.code} - {self.name}'


class FinancialTransaction(models.Model):
    class Source(models.TextChoices):
        MANUAL = 'manual', 'Manual'
        MEMBERSHIP_PAYMENT = 'membership_payment', 'Membership Payment'
        EVENT_PAYMENT = 'event_payment', 'Event Payment'
        CERTIFICATION_PAYMENT = 'certification_payment', 'Certification Payment'

    class TransactionType(models.TextChoices):
        INCOME = 'income', 'Pemasukan'
        EXPENSE = 'expense', 'Pengeluaran'
        ADJUSTMENT = 'adjustment', 'Penyesuaian'

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    transaction_date = models.DateField()
    source = models.CharField(max_length=30, choices=Source.choices, default=Source.MANUAL)
    transaction_type = models.CharField(max_length=20, choices=TransactionType.choices)
    account = models.ForeignKey(FinancialAccount, on_delete=models.PROTECT, related_name='transactions')
    subcategory = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    amount = models.DecimalField(max_digits=20, decimal_places=2)
    is_auto_generated = models.BooleanField(default=False)
    reference_type = models.CharField(max_length=100, blank=True, null=True)
    reference_id = models.CharField(max_length=100, blank=True, null=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='financial_transactions',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-transaction_date', '-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['source', 'reference_type', 'reference_id'],
                condition=Q(is_auto_generated=True, reference_id__isnull=False),
                name='unique_auto_finance_reference',
            )
        ]

    def __str__(self):
        return f'{self.transaction_date} {self.subcategory} {self.amount}'


class FinancialAttachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    transaction = models.ForeignKey(
        FinancialTransaction,
        on_delete=models.CASCADE,
        related_name='attachments',
    )
    file_path = models.CharField(max_length=500)
    file_url = models.URLField(max_length=1000, blank=True)
    original_name = models.CharField(max_length=255, blank=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='financial_attachments',
    )
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-uploaded_at']

    def __str__(self):
        return self.original_name or self.file_path


class FinancialReportConfig(models.Model):
    effective_date = models.DateField(unique=True)
    opening_cash_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    investment_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    inventory_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    other_current_asset_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    fixed_asset_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    long_term_investment_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    other_noncurrent_asset_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    accrued_expense_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    other_current_liability_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    long_term_bank_debt_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    lease_liability_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    other_long_term_liability_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    share_capital_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    paid_in_capital_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    retained_earnings_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    other_equity_balance = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-effective_date']

    def __str__(self):
        return f'Konfigurasi laporan per {self.effective_date}'

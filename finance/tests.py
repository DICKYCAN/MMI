from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.test import TestCase, override_settings
from django.utils import timezone

from config.test_storage import MemoryFileStorage

from .models import FinancialAccount, FinancialAttachment, FinancialTransaction
from .services import build_financial_position_report


TEST_STORAGES = {
    'default': {
        'BACKEND': 'config.test_storage.MemoryFileStorage',
    },
    'staticfiles': {
        'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage',
    },
}


@override_settings(STORAGES=TEST_STORAGES)
class FinanceAttachmentTests(TestCase):
    def setUp(self):
        MemoryFileStorage.clear()
        user_model = get_user_model()
        self.staff = user_model.objects.create_user(
            email='finance-admin@example.com',
            username='finance_admin',
            full_name='Finance Admin',
            password='Password12345',
            is_staff=True,
        )
        self.account = FinancialAccount.objects.create(
            code='4199',
            name='Pendapatan Lainnya',
            account_type=FinancialAccount.AccountType.REVENUE,
        )
        self.transaction = FinancialTransaction.objects.create(
            transaction_date=timezone.localdate(),
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.INCOME,
            account=self.account,
            subcategory='Sponsor Kegiatan',
            description='Transaksi dengan bukti',
            amount=Decimal('100000'),
            created_by=self.staff,
        )

    def test_staff_can_delete_manual_transaction_attachment_and_file(self):
        self.client.force_login(self.staff)
        file_path = default_storage.save(
            f'finance/attachments/{self.transaction.id}/bukti.png',
            ContentFile(b'image-data'),
        )
        attachment = FinancialAttachment.objects.create(
            transaction=self.transaction,
            file_path=file_path,
            file_url=default_storage.url(file_path),
            original_name='bukti.png',
            uploaded_by=self.staff,
        )

        response = self.client.delete(
            f'/api/finance/transactions/{self.transaction.id}/attachments/{attachment.id}/',
        )

        self.assertEqual(response.status_code, 200)
        self.assertFalse(FinancialAttachment.objects.filter(id=attachment.id).exists())
        self.assertFalse(default_storage.exists(file_path))


class FinanceReportTests(TestCase):
    def test_financial_position_includes_manual_cash_adjustment(self):
        account = FinancialAccount.objects.create(
            code='1101',
            name='Kas dan Setara Kas',
            account_type=FinancialAccount.AccountType.ASSET,
        )
        FinancialTransaction.objects.create(
            transaction_date=timezone.localdate(),
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.ADJUSTMENT,
            account=account,
            subcategory='Kas dan Setara Kas',
            description='Saldo kas manual',
            amount=Decimal('250000'),
        )

        report = build_financial_position_report(timezone.localdate())

        self.assertEqual(report['cash'], Decimal('250000'))
        self.assertEqual(report['total_assets'], Decimal('250000'))

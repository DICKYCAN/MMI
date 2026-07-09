import json

from decimal import Decimal
from datetime import timedelta

from django.contrib.auth.models import Group
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.test import TestCase, override_settings
from django.utils import timezone

from config.test_storage import MemoryFileStorage

from .exports import build_coretax_workbook
from .models import FinancialAccount, FinancialAttachment, FinancialReportConfig, FinancialTransaction
from .services import build_financial_position_report, build_profit_loss_report, sync_successful_payments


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
        Group.objects.create(name='Financial Admin').user_set.add(self.staff)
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
    def test_non_operating_income_totals_interest_and_other_income(self):
        today = timezone.localdate()
        interest_account = FinancialAccount.objects.create(
            code='4511',
            name='Pendapatan Bunga',
            account_type=FinancialAccount.AccountType.REVENUE,
        )
        other_income_account = FinancialAccount.objects.create(
            code='4599',
            name='Pendapatan Non Usaha Lainnya',
            account_type=FinancialAccount.AccountType.REVENUE,
        )
        FinancialTransaction.objects.create(
            transaction_date=today,
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.INCOME,
            account=interest_account,
            subcategory='Bunga Bank',
            description='Bunga bank',
            amount=Decimal('150000'),
        )
        FinancialTransaction.objects.create(
            transaction_date=today,
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.INCOME,
            account=other_income_account,
            subcategory='Pendapatan Non Usaha Lainnya',
            description='Pendapatan lain',
            amount=Decimal('25000'),
        )

        report = build_profit_loss_report(today, today)

        self.assertEqual(report['pendapatan_bunga'], Decimal('150000'))
        self.assertEqual(report['bunga_bank'], Decimal('150000'))
        self.assertEqual(report['pendapatan_non_usaha_lainnya'], Decimal('25000'))
        self.assertEqual(report['pendapatan_non_usaha'], Decimal('175000'))

    def test_coretax_export_writes_updated_income_and_equity_rows(self):
        from openpyxl import load_workbook

        today = timezone.localdate()
        FinancialReportConfig.objects.create(
            effective_date=today,
            opening_cash_balance=Decimal('100000'),
            investment_balance=Decimal('20000'),
            accrued_expense_balance=Decimal('50000'),
        )
        interest_account = FinancialAccount.objects.create(
            code='4511',
            name='Pendapatan Bunga',
            account_type=FinancialAccount.AccountType.REVENUE,
        )
        other_income_account = FinancialAccount.objects.create(
            code='4599',
            name='Pendapatan Non Usaha Lainnya',
            account_type=FinancialAccount.AccountType.REVENUE,
        )
        FinancialTransaction.objects.create(
            transaction_date=today,
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.INCOME,
            account=interest_account,
            subcategory='Bunga Bank',
            description='Bunga bank',
            amount=Decimal('150000'),
        )
        FinancialTransaction.objects.create(
            transaction_date=today,
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.INCOME,
            account=other_income_account,
            subcategory='Pendapatan Non Usaha Lainnya',
            description='Pendapatan lain',
            amount=Decimal('25000'),
        )

        workbook = load_workbook(build_coretax_workbook(today, today), data_only=True)
        sheet = workbook['L1D']

        self.assertEqual(sheet['Q52'].value, 150000)
        self.assertEqual(sheet['Q53'].value, 150000)
        self.assertEqual(sheet['Q54'].value, 25000)
        self.assertEqual(sheet['Q55'].value, 175000)
        self.assertEqual(sheet['AE77'].value, 'Modal MMI')
        self.assertEqual(sheet['AC78'].value, 3200)
        self.assertEqual(sheet['AC79'].value, 3299)
        self.assertEqual(sheet['AC80'].value, 3300)
        self.assertEqual(sheet['AS77'].value, 70000)
        self.assertEqual(sheet['AS78'].value, 175000)
        self.assertEqual(sheet['AS80'].value, sheet['U77'].value)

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

    def test_equity_accounts_follow_report_formula(self):
        today = timezone.localdate()
        FinancialReportConfig.objects.create(
            effective_date=today,
            opening_cash_balance=Decimal('100000'),
            investment_balance=Decimal('20000'),
            accrued_expense_balance=Decimal('30000'),
            retained_earnings_balance=Decimal('100000'),
        )
        account = FinancialAccount.objects.create(
            code='4199',
            name='Pendapatan Usaha Lainnya',
            account_type=FinancialAccount.AccountType.REVENUE,
        )
        FinancialTransaction.objects.create(
            transaction_date=today,
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.INCOME,
            account=account,
            subcategory='Sponsor Kegiatan',
            description='Pendapatan berjalan',
            amount=Decimal('50000'),
        )

        report = build_financial_position_report(today)

        self.assertEqual(report['cash'], Decimal('150000'))
        self.assertEqual(report['investment'], Decimal('20000'))
        self.assertEqual(report['accrued_expense'], Decimal('30000'))
        self.assertEqual(report['retained_earnings'], Decimal('50000'))
        self.assertEqual(report['share_capital'], Decimal('90000'))
        self.assertEqual(report['total_liabilities_equity'], report['total_assets'])

    def test_retained_earnings_matches_period_profit_loss_before_tax(self):
        today = timezone.localdate()
        start_date = today
        prior_date = today - timedelta(days=30)
        account = FinancialAccount.objects.create(
            code='4199',
            name='Pendapatan Usaha Lainnya',
            account_type=FinancialAccount.AccountType.REVENUE,
        )
        FinancialTransaction.objects.create(
            transaction_date=prior_date,
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.INCOME,
            account=account,
            subcategory='Sponsor Kegiatan',
            description='Pendapatan sebelum periode',
            amount=Decimal('100000'),
        )
        FinancialTransaction.objects.create(
            transaction_date=today,
            source=FinancialTransaction.Source.MANUAL,
            transaction_type=FinancialTransaction.TransactionType.INCOME,
            account=account,
            subcategory='Sponsor Kegiatan',
            description='Pendapatan periode berjalan',
            amount=Decimal('50000'),
        )

        profit_loss = build_profit_loss_report(start_date, today)
        position = build_financial_position_report(today, start_date=start_date)

        self.assertEqual(profit_loss['laba_sebelum_pajak'], Decimal('50000'))
        self.assertEqual(position['retained_earnings'], profit_loss['laba_sebelum_pajak'])


class FinanceTransactionTests(TestCase):
    def setUp(self):
        user_model = get_user_model()
        self.staff = user_model.objects.create_user(
            email='finance-transaction-admin@example.com',
            username='finance_transaction_admin',
            full_name='Finance Transaction Admin',
            password='Password12345',
            is_staff=True,
        )
        self.finance_group = Group.objects.create(name='Financial Admin')
        self.finance_group.user_set.add(self.staff)

    def test_staff_without_financial_role_cannot_access_finance_api(self):
        user_model = get_user_model()
        staff = user_model.objects.create_user(
            email='staff-only@example.com',
            username='staff_only',
            full_name='Staff Only',
            password='Password12345',
            is_staff=True,
        )
        self.client.force_login(staff)

        response = self.client.get('/api/finance/accounts/')

        self.assertEqual(response.status_code, 403)

    def test_financial_admin_role_can_access_finance_api(self):
        user_model = get_user_model()
        user = user_model.objects.create_user(
            email='financial-role@example.com',
            username='financial_role',
            full_name='Financial Role',
            password='Password12345',
        )
        self.finance_group.user_set.add(user)
        self.client.force_login(user)

        response = self.client.get('/api/finance/accounts/')

        self.assertEqual(response.status_code, 200)

    def test_chairman_role_can_access_finance_api(self):
        user_model = get_user_model()
        user = user_model.objects.create_user(
            email='chairman-role@example.com',
            username='chairman_role',
            full_name='Chairman Role',
            password='Password12345',
        )
        Group.objects.create(name='Chairman').user_set.add(user)
        self.client.force_login(user)

        response = self.client.get('/api/finance/accounts/')

        self.assertEqual(response.status_code, 200)

    def test_sync_payment_records_revenue_without_pass_through_fee(self):
        from membership.models import Membership, MembershipPlan
        from payment.models import Payment

        plan = MembershipPlan.objects.create(
            plan_name='Tahunan',
            price=100000,
            duration_days=12,
        )
        membership = Membership.objects.create(
            id_user=self.staff,
            id_plan=plan,
            status=True,
            start_date=timezone.now(),
            expiry_date=timezone.now() + timedelta(days=365),
        )
        payment = Payment.objects.create(
            order_id='MMI-MBR-TESTFEE',
            id_user=self.staff,
            payment_category=Payment.PaymentType.MEMBERSHIP,
            gross_amount=104450,
            id_membership=membership,
            transaction_status=Payment.Status.SETTLEMENT,
        )

        sync_successful_payments()

        transaction = FinancialTransaction.objects.get(
            source=FinancialTransaction.Source.MEMBERSHIP_PAYMENT,
            reference_id=str(payment.id_payment),
        )
        self.assertEqual(transaction.amount, Decimal('100000'))

    def test_staff_cannot_create_manual_equity_transaction(self):
        FinancialAccount.objects.create(
            code='3102',
            name='Modal MMI',
            account_type=FinancialAccount.AccountType.EQUITY,
        )
        self.client.force_login(self.staff)

        response = self.client.post(
            '/api/finance/transactions/',
            data=json.dumps({
                'transactionDate': timezone.localdate().isoformat(),
                'accountCode': '3102',
                'subcategory': 'Modal MMI',
                'description': 'Input ekuitas manual',
                'amount': '100000',
                'transactionType': FinancialTransaction.TransactionType.ADJUSTMENT,
            }),
            content_type='application/json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn('Akun ekuitas dihitung otomatis', response.json()['message'])
        self.assertFalse(FinancialTransaction.objects.exists())

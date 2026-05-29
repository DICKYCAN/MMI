from datetime import date
from decimal import Decimal

from django.db.models import Sum

from .models import FinancialAccount, FinancialReportConfig, FinancialTransaction


DEFAULT_ACCOUNTS = [
    ('1101', 'Kas dan Setara Kas', FinancialAccount.AccountType.ASSET),
    ('1200', 'Investasi', FinancialAccount.AccountType.ASSET),
    ('1401', 'Persediaan', FinancialAccount.AccountType.ASSET),
    ('1499', 'Aset Lancar Lainnya', FinancialAccount.AccountType.ASSET),
    ('1521', 'Aset Tetap dan Inventaris', FinancialAccount.AccountType.ASSET),
    ('1599', 'Investasi Jangka Panjang Lainnya', FinancialAccount.AccountType.ASSET),
    ('1698', 'Aset Tidak Lancar Lainnya', FinancialAccount.AccountType.ASSET),
    ('2195', 'Beban yang Masih Harus Dibayar', FinancialAccount.AccountType.LIABILITY),
    ('2228', 'Liabilitas Jangka Pendek Lainnya', FinancialAccount.AccountType.LIABILITY),
    ('2301', 'Utang Bank Jangka Panjang', FinancialAccount.AccountType.LIABILITY),
    ('2312', 'Liabilitas Sewa Jangka Panjang', FinancialAccount.AccountType.LIABILITY),
    ('2998', 'Liabilitas Jangka Panjang Lainnya', FinancialAccount.AccountType.LIABILITY),
    ('3102', 'Modal Saham', FinancialAccount.AccountType.EQUITY),
    ('3120', 'Tambahan Modal Disetor', FinancialAccount.AccountType.EQUITY),
    ('3200', 'Laba Ditahan / Saldo Dana', FinancialAccount.AccountType.EQUITY),
    ('3298', 'Ekuitas Lainnya', FinancialAccount.AccountType.EQUITY),
    ('4021', 'Pendapatan Jasa', FinancialAccount.AccountType.REVENUE),
    ('4199', 'Pendapatan Usaha Lainnya', FinancialAccount.AccountType.REVENUE),
    ('4511', 'Pendapatan Bunga', FinancialAccount.AccountType.REVENUE),
    ('4599', 'Pendapatan Non Usaha Lainnya', FinancialAccount.AccountType.REVENUE),
    ('5311', 'Honorarium', FinancialAccount.AccountType.EXPENSE),
    ('5313', 'Beban Transportasi', FinancialAccount.AccountType.EXPENSE),
    ('5320', 'Beban Pemasaran atau Promosi', FinancialAccount.AccountType.EXPENSE),
    ('5399', 'Beban Usaha Lainnya', FinancialAccount.AccountType.EXPENSE),
    ('5409', 'Sumbangan', FinancialAccount.AccountType.EXPENSE),
    ('5499', 'Beban Non Usaha Lainnya', FinancialAccount.AccountType.EXPENSE),
]

SUBCATEGORIES_BY_ACCOUNT = {
    '4021': ['Pendapatan Event', 'Pendapatan Sertifikasi'],
    '4199': ['Sponsor Kegiatan', 'Iuran Anggota', 'Sponsor Umum'],
    '4511': ['Bunga Bank'],
    '5311': ['Honor Admin', 'Honor Narasumber', 'Honor Lembaga'],
    '5313': ['Transportasi Pengurus', 'Transportasi Kegiatan'],
    '5320': ['Desain Logo atau Video', 'Cetak Materi', 'Sertifikat', 'Promosi Kegiatan'],
    '5399': [
        'Biaya Monthly Charge',
        'Biaya Administrasi Bank',
        'Pajak Bank',
        'Biaya Transfer',
        'Biaya Lain-lain',
    ],
    '5409': ['Beasiswa', 'Karangan Bunga', 'Bantuan atau Sumbangan'],
    '5499': ['Beban Non Usaha Lainnya'],
}

FINANCIAL_POSITION_ACCOUNT_CODES = {
    'cash': '1101',
    'investment': '1200',
    'inventory': '1401',
    'other_current_asset': '1499',
    'fixed_asset': '1521',
    'long_term_investment': '1599',
    'other_noncurrent_asset': '1698',
    'accrued_expense': '2195',
    'other_current_liability': '2228',
    'long_term_bank_debt': '2301',
    'lease_liability': '2312',
    'other_long_term_liability': '2998',
    'share_capital': '3102',
    'paid_in_capital': '3120',
    'retained_earnings': '3200',
    'other_equity': '3298',
}


def ensure_default_accounts():
    for code, name, account_type in DEFAULT_ACCOUNTS:
        FinancialAccount.objects.get_or_create(
            code=code,
            defaults={'name': name, 'account_type': account_type},
        )


def account_for_code(code):
    ensure_default_accounts()
    return FinancialAccount.objects.get(code=code)


def transaction_type_for_account(account):
    if account.account_type == FinancialAccount.AccountType.EXPENSE:
        return FinancialTransaction.TransactionType.EXPENSE
    if account.account_type == FinancialAccount.AccountType.REVENUE:
        return FinancialTransaction.TransactionType.INCOME
    return FinancialTransaction.TransactionType.ADJUSTMENT


def sync_successful_payments():
    sync_membership_and_event_payments()
    sync_certification_registrations()


def sync_membership_and_event_payments():
    from payment.models import Payment

    paid_statuses = [Payment.Status.SETTLEMENT, Payment.Status.CAPTURE]
    qs = Payment.objects.select_related(
        'id_user',
        'id_membership',
        'id_membership__id_plan',
        'id_registration',
        'id_registration__id_event',
    ).filter(transaction_status__in=paid_statuses)

    for payment in qs:
        if payment.payment_category == Payment.PaymentType.MEMBERSHIP:
            account = account_for_code('4199')
            source = FinancialTransaction.Source.MEMBERSHIP_PAYMENT
            subcategory = 'Iuran Anggota'
            title = payment.id_membership.id_plan.plan_name if payment.id_membership and payment.id_membership.id_plan else 'Membership'
            description = f'Payment membership {title} ({payment.order_id})'
        elif payment.payment_category == Payment.PaymentType.EVENT:
            account = account_for_code('4021')
            source = FinancialTransaction.Source.EVENT_PAYMENT
            subcategory = 'Pendapatan Event'
            event_name = (
                payment.id_registration.id_event.event_name
                if payment.id_registration and payment.id_registration.id_event
                else 'Event'
            )
            description = f'Payment event {event_name} ({payment.order_id})'
        else:
            continue

        FinancialTransaction.objects.get_or_create(
            source=source,
            reference_type='payment.Payment',
            reference_id=str(payment.id_payment),
            defaults={
                'transaction_date': payment.updated_at.date(),
                'transaction_type': FinancialTransaction.TransactionType.INCOME,
                'account': account,
                'subcategory': subcategory,
                'description': description,
                'amount': Decimal(payment.gross_amount),
                'is_auto_generated': True,
                'created_by': payment.id_user,
            },
        )


def sync_certification_registrations():
    try:
        from certification.models import Registration
        from membership.models import Membership
    except ImportError:
        return

    qs = Registration.objects.select_related('id_user', 'id_program').filter(paid=True)
    account = account_for_code('4021')
    for registration in qs:
        registered_at = registration.tanggal_daftar
        has_active_membership = Membership.objects.filter(
            id_user=registration.id_user,
            status=True,
            start_date__lte=registered_at,
            expiry_date__gt=registered_at,
        ).exists()
        amount = (
            registration.id_program.member_price
            if has_active_membership
            else registration.id_program.nonmember_price
        )
        if amount <= 0:
            continue

        FinancialTransaction.objects.get_or_create(
            source=FinancialTransaction.Source.CERTIFICATION_PAYMENT,
            reference_type='certification.Registration',
            reference_id=str(registration.id_pendaftaran),
            defaults={
                'transaction_date': registered_at.date(),
                'transaction_type': FinancialTransaction.TransactionType.INCOME,
                'account': account,
                'subcategory': 'Pendapatan Sertifikasi',
                'description': f'Payment sertifikasi {registration.id_program.title}',
                'amount': Decimal(amount),
                'is_auto_generated': True,
                'created_by': registration.id_user,
            },
        )


def filter_transactions(start_date=None, end_date=None, through_end_date=False):
    qs = FinancialTransaction.objects.select_related('account', 'created_by').prefetch_related('attachments')
    if start_date and not through_end_date:
        qs = qs.filter(transaction_date__gte=start_date)
    if end_date:
        qs = qs.filter(transaction_date__lte=end_date)
    return qs


def sum_transactions(qs, transaction_type=None, account_code=None, subcategory=None):
    if transaction_type:
        qs = qs.filter(transaction_type=transaction_type)
    if account_code:
        qs = qs.filter(account__code=account_code)
    if subcategory:
        qs = qs.filter(subcategory=subcategory)
    return qs.aggregate(total=Sum('amount'))['total'] or Decimal('0')


def sum_financial_position_adjustments(qs, key):
    return sum_transactions(
        qs,
        transaction_type=FinancialTransaction.TransactionType.ADJUSTMENT,
        account_code=FINANCIAL_POSITION_ACCOUNT_CODES[key],
    )


def latest_report_config(end_date):
    config = FinancialReportConfig.objects.filter(effective_date__lte=end_date).first()
    if config:
        return config
    return FinancialReportConfig(effective_date=date.min)


def build_profit_loss_report(start_date, end_date):
    qs = filter_transactions(start_date, end_date)

    values = {
        'pendapatan_event': sum_transactions(qs, account_code='4021', subcategory='Pendapatan Event'),
        'pendapatan_sertifikasi': sum_transactions(qs, account_code='4021', subcategory='Pendapatan Sertifikasi'),
        'sponsor_kegiatan': sum_transactions(qs, account_code='4199', subcategory='Sponsor Kegiatan'),
        'iuran_anggota': sum_transactions(qs, account_code='4199', subcategory='Iuran Anggota'),
        'sponsor_umum': sum_transactions(qs, account_code='4199', subcategory='Sponsor Umum'),
        'honor_admin': sum_transactions(qs, account_code='5311', subcategory='Honor Admin'),
        'honor_narasumber': sum_transactions(qs, account_code='5311', subcategory='Honor Narasumber'),
        'honor_lembaga': sum_transactions(qs, account_code='5311', subcategory='Honor Lembaga'),
        'transportasi_pengurus': sum_transactions(qs, account_code='5313', subcategory='Transportasi Pengurus'),
        'transportasi_kegiatan': sum_transactions(qs, account_code='5313', subcategory='Transportasi Kegiatan'),
        'desain_logo_video': sum_transactions(qs, account_code='5320', subcategory='Desain Logo atau Video'),
        'cetak_materi': sum_transactions(qs, account_code='5320', subcategory='Cetak Materi'),
        'sertifikat': sum_transactions(qs, account_code='5320', subcategory='Sertifikat'),
        'promosi_kegiatan': sum_transactions(qs, account_code='5320', subcategory='Promosi Kegiatan'),
        'beasiswa': sum_transactions(qs, account_code='5409', subcategory='Beasiswa'),
        'karangan_bunga': sum_transactions(qs, account_code='5409', subcategory='Karangan Bunga'),
        'bantuan_sumbangan': sum_transactions(qs, account_code='5409', subcategory='Bantuan atau Sumbangan'),
        'monthly_charge': sum_transactions(qs, account_code='5399', subcategory='Biaya Monthly Charge'),
        'administrasi_bank': sum_transactions(qs, account_code='5399', subcategory='Biaya Administrasi Bank'),
        'pajak_bank': sum_transactions(qs, account_code='5399', subcategory='Pajak Bank'),
        'biaya_transfer': sum_transactions(qs, account_code='5399', subcategory='Biaya Transfer'),
        'biaya_lain': sum_transactions(qs, account_code='5399', subcategory='Biaya Lain-lain'),
        'bunga_bank': sum_transactions(qs, account_code='4511', subcategory='Bunga Bank'),
        'beban_non_usaha_lain': sum_transactions(qs, account_code='5499'),
    }
    values['pendapatan_jasa'] = values['pendapatan_event'] + values['pendapatan_sertifikasi']
    values['pendapatan_usaha_lainnya'] = values['sponsor_kegiatan'] + values['iuran_anggota'] + values['sponsor_umum']
    values['total_pendapatan'] = values['pendapatan_jasa'] + values['pendapatan_usaha_lainnya']
    values['honorarium'] = values['honor_admin'] + values['honor_narasumber'] + values['honor_lembaga']
    values['transportasi'] = values['transportasi_pengurus'] + values['transportasi_kegiatan']
    values['promosi'] = values['desain_logo_video'] + values['cetak_materi'] + values['sertifikat'] + values['promosi_kegiatan']
    values['sumbangan'] = values['beasiswa'] + values['karangan_bunga'] + values['bantuan_sumbangan']
    values['beban_lainnya'] = (
        values['monthly_charge']
        + values['administrasi_bank']
        + values['pajak_bank']
        + values['biaya_transfer']
        + values['biaya_lain']
    )
    values['total_beban_usaha'] = (
        values['honorarium']
        + values['transportasi']
        + values['promosi']
        + values['sumbangan']
        + values['beban_lainnya']
    )
    values['laba_usaha'] = values['total_pendapatan'] - values['total_beban_usaha']
    values['pendapatan_non_usaha'] = values['bunga_bank']
    values['beban_non_usaha'] = values['beban_non_usaha_lain']
    values['laba_non_usaha'] = values['pendapatan_non_usaha'] - values['beban_non_usaha']
    values['laba_sebelum_pajak'] = values['laba_usaha'] + values['laba_non_usaha']
    return values


def build_financial_position_report(end_date):
    config = latest_report_config(end_date)
    qs = filter_transactions(end_date=end_date, through_end_date=True)
    total_income = sum_transactions(qs, transaction_type=FinancialTransaction.TransactionType.INCOME)
    total_expense = sum_transactions(qs, transaction_type=FinancialTransaction.TransactionType.EXPENSE)
    net_income = total_income - total_expense

    cash = config.opening_cash_balance + net_income + sum_financial_position_adjustments(qs, 'cash')
    investment = config.investment_balance + sum_financial_position_adjustments(qs, 'investment')
    inventory = config.inventory_balance + sum_financial_position_adjustments(qs, 'inventory')
    other_current_asset = config.other_current_asset_balance + sum_financial_position_adjustments(qs, 'other_current_asset')
    fixed_asset = config.fixed_asset_balance + sum_financial_position_adjustments(qs, 'fixed_asset')
    long_term_investment = config.long_term_investment_balance + sum_financial_position_adjustments(qs, 'long_term_investment')
    other_noncurrent_asset = config.other_noncurrent_asset_balance + sum_financial_position_adjustments(qs, 'other_noncurrent_asset')
    total_assets = (
        cash
        + investment
        + inventory
        + other_current_asset
        + fixed_asset
        + long_term_investment
        + other_noncurrent_asset
    )

    accrued_expense = config.accrued_expense_balance + sum_financial_position_adjustments(qs, 'accrued_expense')
    other_current_liability = config.other_current_liability_balance + sum_financial_position_adjustments(qs, 'other_current_liability')
    long_term_bank_debt = config.long_term_bank_debt_balance + sum_financial_position_adjustments(qs, 'long_term_bank_debt')
    lease_liability = config.lease_liability_balance + sum_financial_position_adjustments(qs, 'lease_liability')
    other_long_term_liability = config.other_long_term_liability_balance + sum_financial_position_adjustments(qs, 'other_long_term_liability')
    total_liabilities = (
        accrued_expense
        + other_current_liability
        + long_term_bank_debt
        + lease_liability
        + other_long_term_liability
    )

    share_capital = config.share_capital_balance + sum_financial_position_adjustments(qs, 'share_capital')
    paid_in_capital = config.paid_in_capital_balance + sum_financial_position_adjustments(qs, 'paid_in_capital')
    retained_earnings = config.retained_earnings_balance + sum_financial_position_adjustments(qs, 'retained_earnings')
    other_equity = config.other_equity_balance + sum_financial_position_adjustments(qs, 'other_equity')
    configured_equity = (
        share_capital
        + paid_in_capital
        + retained_earnings
        + other_equity
    )
    if configured_equity == 0:
        retained_earnings = total_assets - total_liabilities - other_equity

    total_equity = (
        share_capital
        + paid_in_capital
        + retained_earnings
        + other_equity
    )

    return {
        'cash': cash,
        'investment': investment,
        'inventory': inventory,
        'other_current_asset': other_current_asset,
        'fixed_asset': fixed_asset,
        'long_term_investment': long_term_investment,
        'other_noncurrent_asset': other_noncurrent_asset,
        'total_assets': total_assets,
        'accrued_expense': accrued_expense,
        'other_current_liability': other_current_liability,
        'long_term_bank_debt': long_term_bank_debt,
        'lease_liability': lease_liability,
        'other_long_term_liability': other_long_term_liability,
        'total_liabilities': total_liabilities,
        'share_capital': share_capital,
        'paid_in_capital': paid_in_capital,
        'retained_earnings': retained_earnings,
        'other_equity': other_equity,
        'total_equity': total_equity,
        'total_liabilities_equity': total_liabilities + total_equity,
    }


def build_dashboard(start_date, end_date):
    qs = filter_transactions(start_date, end_date)
    total_income = sum_transactions(qs, transaction_type=FinancialTransaction.TransactionType.INCOME)
    total_expense = sum_transactions(qs, transaction_type=FinancialTransaction.TransactionType.EXPENSE)
    position = build_financial_position_report(end_date)
    by_source = {
        item['source']: item['total'] or Decimal('0')
        for item in qs.filter(transaction_type=FinancialTransaction.TransactionType.INCOME)
        .values('source')
        .annotate(total=Sum('amount'))
    }
    by_expense_category = {
        item['account__name']: item['total'] or Decimal('0')
        for item in qs.filter(transaction_type=FinancialTransaction.TransactionType.EXPENSE)
        .values('account__name')
        .annotate(total=Sum('amount'))
    }
    return {
        'total_income': total_income,
        'total_expense': total_expense,
        'net_income': total_income - total_expense,
        'cash_balance': position['cash'],
        'transaction_count': qs.count(),
        'income_by_source': by_source,
        'expense_by_category': by_expense_category,
    }

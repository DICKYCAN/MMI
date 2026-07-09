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
    ('3102', 'Modal MMI', FinancialAccount.AccountType.EQUITY),
    ('3200', 'Laba Ditahan / Saldo Dana', FinancialAccount.AccountType.EQUITY),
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
    'retained_earnings': '3200',
}

PAYMENT_PASS_THROUGH_FEE = Decimal('4450')


def ensure_default_accounts():
    default_codes = [code for code, _name, _account_type in DEFAULT_ACCOUNTS]
    existing_codes = set(
        FinancialAccount.objects.filter(code__in=default_codes).values_list('code', flat=True)
    )
    missing_accounts = [
        FinancialAccount(code=code, name=name, account_type=account_type)
        for code, name, account_type in DEFAULT_ACCOUNTS
        if code not in existing_codes
    ]
    if missing_accounts:
        FinancialAccount.objects.bulk_create(missing_accounts, ignore_conflicts=True)


def account_for_code(code):
    ensure_default_accounts()
    return FinancialAccount.objects.get(code=code)


def transaction_type_for_account(account):
    if account.account_type == FinancialAccount.AccountType.EXPENSE:
        return FinancialTransaction.TransactionType.EXPENSE
    if account.account_type == FinancialAccount.AccountType.REVENUE:
        return FinancialTransaction.TransactionType.INCOME
    return FinancialTransaction.TransactionType.ADJUSTMENT


def payment_revenue_amount(payment):
    amount = Decimal(payment.gross_amount or 0)
    if amount >= PAYMENT_PASS_THROUGH_FEE:
        return amount - PAYMENT_PASS_THROUGH_FEE
    return amount


def save_auto_payment_transaction(source, payment, account, subcategory, description):
    amount = payment_revenue_amount(payment)
    transaction, created = FinancialTransaction.objects.get_or_create(
        source=source,
        reference_type='payment.Payment',
        reference_id=str(payment.id_payment),
        defaults={
            'transaction_date': payment.updated_at.date(),
            'transaction_type': FinancialTransaction.TransactionType.INCOME,
            'account': account,
            'subcategory': subcategory,
            'description': description,
            'amount': amount,
            'is_auto_generated': True,
            'created_by': payment.id_user,
        },
    )
    if not created and transaction.amount != amount:
        transaction.amount = amount
        transaction.save(update_fields=['amount', 'updated_at'])


def sync_successful_payments():
    sync_membership_and_event_payments()
    sync_certification_registrations()


def sync_membership_and_event_payments():
    from payment.models import Payment

    ensure_default_accounts()
    membership_account = FinancialAccount.objects.get(code='4199')
    event_account = FinancialAccount.objects.get(code='4021')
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
            account = membership_account
            source = FinancialTransaction.Source.MEMBERSHIP_PAYMENT
            subcategory = 'Iuran Anggota'
            title = payment.id_membership.id_plan.plan_name if payment.id_membership and payment.id_membership.id_plan else 'Membership'
            description = f'Payment membership {title} ({payment.order_id})'
        elif payment.payment_category == Payment.PaymentType.EVENT:
            account = event_account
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

        save_auto_payment_transaction(
            source,
            payment,
            account,
            subcategory,
            description,
        )


def sync_certification_registrations():
    try:
        from payment.models import Payment
    except ImportError:
        return

    ensure_default_accounts()
    paid_statuses = [Payment.Status.SETTLEMENT, Payment.Status.CAPTURE]
    qs = Payment.objects.select_related(
        'id_user',
        'id_certification_registration',
        'id_certification_registration__id_program',
    ).filter(
        payment_category=Payment.PaymentType.CERTIFICATION,
        transaction_status__in=paid_statuses,
        id_certification_registration__paid=True,
    )
    account = FinancialAccount.objects.get(code='4021')
    for payment in qs:
        registration = payment.id_certification_registration
        if not registration:
            continue

        save_auto_payment_transaction(
            FinancialTransaction.Source.CERTIFICATION_PAYMENT,
            payment,
            account,
            'Pendapatan Sertifikasi',
            f'Payment sertifikasi {registration.id_program.title}',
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


def sum_by_account_and_subcategory(qs):
    return {
        (item['account__code'], item['subcategory']): item['total'] or Decimal('0')
        for item in qs.values('account__code', 'subcategory').annotate(total=Sum('amount'))
    }


def amount_for_group(grouped_amounts, account_code, subcategory=None):
    if subcategory is not None:
        return grouped_amounts.get((account_code, subcategory), Decimal('0'))
    return sum(
        amount
        for (code, _subcategory), amount in grouped_amounts.items()
        if code == account_code
    )


def sum_by_transaction_type(qs):
    return {
        item['transaction_type']: item['total'] or Decimal('0')
        for item in qs.values('transaction_type').annotate(total=Sum('amount'))
    }


def sum_adjustments_by_account(qs):
    return {
        item['account__code']: item['total'] or Decimal('0')
        for item in qs.filter(
            transaction_type=FinancialTransaction.TransactionType.ADJUSTMENT
        ).values('account__code').annotate(total=Sum('amount'))
    }


def build_profit_loss_report(start_date, end_date):
    qs = filter_transactions(start_date, end_date)
    grouped_amounts = sum_by_account_and_subcategory(qs)

    values = {
        'pendapatan_event': amount_for_group(grouped_amounts, '4021', 'Pendapatan Event'),
        'pendapatan_sertifikasi': amount_for_group(grouped_amounts, '4021', 'Pendapatan Sertifikasi'),
        'sponsor_kegiatan': amount_for_group(grouped_amounts, '4199', 'Sponsor Kegiatan'),
        'iuran_anggota': amount_for_group(grouped_amounts, '4199', 'Iuran Anggota'),
        'sponsor_umum': amount_for_group(grouped_amounts, '4199', 'Sponsor Umum'),
        'honor_admin': amount_for_group(grouped_amounts, '5311', 'Honor Admin'),
        'honor_narasumber': amount_for_group(grouped_amounts, '5311', 'Honor Narasumber'),
        'honor_lembaga': amount_for_group(grouped_amounts, '5311', 'Honor Lembaga'),
        'transportasi_pengurus': amount_for_group(grouped_amounts, '5313', 'Transportasi Pengurus'),
        'transportasi_kegiatan': amount_for_group(grouped_amounts, '5313', 'Transportasi Kegiatan'),
        'desain_logo_video': amount_for_group(grouped_amounts, '5320', 'Desain Logo atau Video'),
        'cetak_materi': amount_for_group(grouped_amounts, '5320', 'Cetak Materi'),
        'sertifikat': amount_for_group(grouped_amounts, '5320', 'Sertifikat'),
        'promosi_kegiatan': amount_for_group(grouped_amounts, '5320', 'Promosi Kegiatan'),
        'beasiswa': amount_for_group(grouped_amounts, '5409', 'Beasiswa'),
        'karangan_bunga': amount_for_group(grouped_amounts, '5409', 'Karangan Bunga'),
        'bantuan_sumbangan': amount_for_group(grouped_amounts, '5409', 'Bantuan atau Sumbangan'),
        'monthly_charge': amount_for_group(grouped_amounts, '5399', 'Biaya Monthly Charge'),
        'administrasi_bank': amount_for_group(grouped_amounts, '5399', 'Biaya Administrasi Bank'),
        'pajak_bank': amount_for_group(grouped_amounts, '5399', 'Pajak Bank'),
        'biaya_transfer': amount_for_group(grouped_amounts, '5399', 'Biaya Transfer'),
        'biaya_lain': amount_for_group(grouped_amounts, '5399', 'Biaya Lain-lain'),
        'pendapatan_bunga': amount_for_group(grouped_amounts, '4511'),
        'bunga_bank': amount_for_group(grouped_amounts, '4511', 'Bunga Bank'),
        'pendapatan_non_usaha_lainnya': amount_for_group(grouped_amounts, '4599'),
        'beban_non_usaha_lain': amount_for_group(grouped_amounts, '5499'),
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
    values['pendapatan_non_usaha'] = values['pendapatan_bunga'] + values['pendapatan_non_usaha_lainnya']
    values['beban_non_usaha'] = values['beban_non_usaha_lain']
    values['laba_non_usaha'] = values['pendapatan_non_usaha'] - values['beban_non_usaha']
    values['laba_sebelum_pajak'] = values['laba_usaha'] + values['laba_non_usaha']
    return values


def build_financial_position_report(end_date, start_date=None):
    config = latest_report_config(end_date)
    position_qs = filter_transactions(end_date=end_date, through_end_date=True)
    profit_loss_qs = filter_transactions(start_date, end_date) if start_date else position_qs
    totals_by_type = sum_by_transaction_type(profit_loss_qs)
    adjustments_by_account = sum_adjustments_by_account(position_qs)
    total_income = totals_by_type.get(FinancialTransaction.TransactionType.INCOME, Decimal('0'))
    total_expense = totals_by_type.get(FinancialTransaction.TransactionType.EXPENSE, Decimal('0'))
    net_income = total_income - total_expense

    def adjustment(key):
        return adjustments_by_account.get(FINANCIAL_POSITION_ACCOUNT_CODES[key], Decimal('0'))

    cash = config.opening_cash_balance + net_income + adjustment('cash')
    investment = config.investment_balance + adjustment('investment')
    inventory = config.inventory_balance + adjustment('inventory')
    other_current_asset = config.other_current_asset_balance + adjustment('other_current_asset')
    fixed_asset = config.fixed_asset_balance + adjustment('fixed_asset')
    long_term_investment = config.long_term_investment_balance + adjustment('long_term_investment')
    other_noncurrent_asset = config.other_noncurrent_asset_balance + adjustment('other_noncurrent_asset')
    total_assets = (
        cash
        + investment
        + inventory
        + other_current_asset
        + fixed_asset
        + long_term_investment
        + other_noncurrent_asset
    )

    accrued_expense = config.accrued_expense_balance + adjustment('accrued_expense')
    other_current_liability = config.other_current_liability_balance + adjustment('other_current_liability')
    long_term_bank_debt = config.long_term_bank_debt_balance + adjustment('long_term_bank_debt')
    lease_liability = config.lease_liability_balance + adjustment('lease_liability')
    other_long_term_liability = config.other_long_term_liability_balance + adjustment('other_long_term_liability')
    total_liabilities = (
        accrued_expense
        + other_current_liability
        + long_term_bank_debt
        + lease_liability
        + other_long_term_liability
    )

    retained_earnings = net_income
    share_capital = total_assets - total_liabilities - retained_earnings
    total_equity = (
        share_capital
        + retained_earnings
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
        'retained_earnings': retained_earnings,
        'total_equity': total_equity,
        'total_liabilities_equity': total_liabilities + total_equity,
    }


def build_dashboard(start_date, end_date):
    qs = filter_transactions(start_date, end_date)
    position = build_financial_position_report(end_date, start_date=start_date)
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
    total_income = sum(by_source.values(), Decimal('0'))
    total_expense = sum(by_expense_category.values(), Decimal('0'))
    return {
        'total_income': total_income,
        'total_expense': total_expense,
        'net_income': total_income - total_expense,
        'cash_balance': position['cash'],
        'transaction_count': qs.count(),
        'income_by_source': by_source,
        'expense_by_category': by_expense_category,
    }

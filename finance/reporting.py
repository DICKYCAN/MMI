from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from io import BytesIO
from pathlib import Path
import re

from django.conf import settings
from django.db.models import Q
from openpyxl.styles import Alignment, Font
from openpyxl.utils import get_column_letter

from .models import Akun, JurnalTransaksi, Pendapatan

try:
    from openpyxl import load_workbook
except ImportError:  # pragma: no cover - surfaced as a clear runtime error
    load_workbook = None


TEMPLATE_PATH = settings.BASE_DIR / 'templates' / 'reports' / 'spt_tahunan_badan_l1d_l4_l8.xlsx'


@dataclass(frozen=True)
class AnnualReportRequest:
    tax_year: int
    npwp: str
    entity_name: str
    period_start: date
    period_end: date
    corporate_tax_rate: Decimal


class ReportTemplateError(RuntimeError):
    pass


def parse_report_request(payload):
    tax_year = int(payload.get('taxYear') or payload.get('tax_year') or date.today().year)
    period_start = parse_date(payload.get('periodStart') or payload.get('period_start') or f'{tax_year}-01-01')
    period_end = parse_date(payload.get('periodEnd') or payload.get('period_end') or f'{tax_year}-12-31')
    raw_rate = str(payload.get('corporateTaxRate') or payload.get('corporate_tax_rate') or '22').replace('%', '')
    corporate_tax_rate = Decimal(raw_rate) / Decimal('100')
    npwp = str(payload.get('npwp') or '').strip()
    if len(re.sub(r'\D', '', npwp)) != 16:
        raise ValueError('NPWP wajib berisi tepat 16 angka.')
    return AnnualReportRequest(
        tax_year=tax_year,
        npwp=npwp,
        entity_name=str(payload.get('entityName') or payload.get('entity_name') or '').strip(),
        period_start=period_start,
        period_end=period_end,
        corporate_tax_rate=corporate_tax_rate,
    )


def parse_date(value):
    if isinstance(value, date):
        return value
    return datetime.strptime(str(value), '%Y-%m-%d').date()


def build_annual_report(payload):
    if load_workbook is None:
        raise ReportTemplateError('Dependency openpyxl belum terpasang. Jalankan pip install -r requirements.txt.')
    if not Path(TEMPLATE_PATH).exists():
        raise ReportTemplateError(f'Template laporan tidak ditemukan: {TEMPLATE_PATH}')

    request = parse_report_request(payload)
    workbook = load_workbook(TEMPLATE_PATH)

    journals = get_paid_journals(request)
    commercial_by_code = sum_journals_by_code(journals)
    revenue_tax_buckets = sum_revenue_tax_buckets(request)

    fill_l1d(workbook['L1D'], commercial_by_code, revenue_tax_buckets)
    fill_l4(workbook['L4'], request)
    fill_l8(workbook['L8'], request, commercial_by_code)
    fill_identity(workbook, request)

    output = BytesIO()
    workbook.save(output)
    output.seek(0)
    filename = build_filename(request)
    return filename, output.getvalue()


def get_paid_journals(request):
    paid_in_period = (
        Q(paid_at__date__gte=request.period_start, paid_at__date__lte=request.period_end)
        | Q(paid_at__isnull=True, tanggal_transaksi__gte=request.period_start, tanggal_transaksi__lte=request.period_end)
    )
    return (
        JurnalTransaksi.objects.select_related('id_akun')
        .filter(status_pembayaran=JurnalTransaksi.StatusPembayaran.PAID)
        .filter(paid_in_period)
    )


def sum_journals_by_code(journals):
    totals = defaultdict(Decimal)
    for journal in journals:
        totals[journal.id_akun.kode_akun] += journal.nominal
    add_l1d_subtotals(totals)
    return totals


def sum_revenue_tax_buckets(request):
    buckets = {
        Akun.KategoriPajak.OBJEK_TIDAK_FINAL: defaultdict(Decimal),
        Akun.KategoriPajak.FINAL: defaultdict(Decimal),
        Akun.KategoriPajak.NON_OBJEK: defaultdict(Decimal),
    }
    queryset = (
        Pendapatan.objects.select_related('id_jurnal__id_akun')
        .filter(status=Pendapatan.Status.VALID)
        .filter(id_jurnal__status_pembayaran=JurnalTransaksi.StatusPembayaran.PAID)
        .filter(
            Q(id_jurnal__paid_at__date__gte=request.period_start, id_jurnal__paid_at__date__lte=request.period_end)
            | Q(
                id_jurnal__paid_at__isnull=True,
                id_jurnal__tanggal_transaksi__gte=request.period_start,
                id_jurnal__tanggal_transaksi__lte=request.period_end,
            )
        )
    )
    for income in queryset:
        category = income.kategori_pajak or income.id_jurnal.id_akun.kategori_pajak
        if category in buckets:
            buckets[category][income.id_jurnal.id_akun.kode_akun] += income.id_jurnal.nominal
    return buckets


def add_l1d_subtotals(totals):
    totals['4300'] = totals['4021'] + totals['4013'] - totals['5020']
    totals['5400'] = sum(totals[code] for code in [
        '5311', '5312', '5313', '5314', '5315', '5316', '5317', '5318', '5319', '5320', '5321', '5399'
    ])
    totals['4500'] = totals['4300'] + totals['4199'] - totals['5400']
    totals['4600'] = totals['4501'] + totals['4503'] + totals['4511'] + totals['4599']
    totals['5500'] = totals['5405'] + totals['5409'] + totals['5421'] + totals['5499']
    totals['4700'] = totals['4600'] - totals['5500']
    totals['4800'] = totals['4500'] + totals['4700']

    asset_codes = [
        '1101', '1122', '1123', '1124', '1125', '1131', '1181', '1200', '1401', '1421', '1422', '1423',
        '1499', '1501', '1521', '1522', '1551', '1599', '1600', '1601', '1611', '1651', '1658', '1698',
    ]
    liability_codes = [
        '2102', '2103', '2111', '2186', '2187', '2191', '2192', '2195', '2201', '2202', '2203', '2228',
        '2301', '2303', '2304', '2312', '2321', '2322', '2998',
    ]
    equity_codes = ['3102', '3120', '3200', '3297', '3298']
    totals['1700'] = sum(totals[code] for code in asset_codes)
    totals['2999'] = sum(totals[code] for code in liability_codes)
    totals['3299'] = sum(totals[code] for code in equity_codes)
    totals['3300'] = totals['2999'] + totals['3299']


def fill_identity(workbook, request):
    identity_ranges = {
        'L1D': {'npwp_column': 'R', 'year_column': 'AQ'},
        'L4': {'npwp_column': 'O', 'year_column': 'AJ'},
        'L8': {'npwp_column': 'O', 'year_column': 'AJ'},
    }
    for sheet_name, ranges in identity_ranges.items():
        sheet = workbook[sheet_name]
        write_digits(sheet, 9, ranges['year_column'], str(request.tax_year), 4)
        write_digits(sheet, 9, ranges['npwp_column'], request.npwp, 16)


def write_digits(sheet, row, start_column, raw_value, length):
    digits = re.sub(r'\D', '', str(raw_value or ''))[:length]
    start_index = column_index(start_column)
    for offset in range(length):
        cell = sheet[f'{get_column_letter(start_index + offset)}{row}']
        cell.font = Font(
            name=cell.font.name,
            size=10,
            bold=cell.font.bold,
            italic=cell.font.italic,
            underline=cell.font.underline,
            color='FF000000',
        )
        cell.alignment = Alignment(horizontal='center', vertical='center')
        cell.number_format = '@'
        cell.value = digits[offset] if offset < len(digits) else None


def column_index(column):
    total = 0
    for char in column.upper():
        total = total * 26 + ord(char) - ord('A') + 1
    return total


def build_filename(request):
    entity = re.sub(r'[^A-Za-z0-9]+', '-', request.entity_name.strip()).strip('-').lower()
    entity = entity or 'badan'
    return f'laporan-tahunan-{entity}-{request.tax_year}-l1d-l4-l8.xlsx'


def fill_l1d(sheet, totals, tax_buckets):
    for row in range(1, sheet.max_row + 1):
        if row < 14:
            continue
        code = sheet[f'B{row}'].value
        if code and str(code).isdigit():
            code = str(code)
            value = totals[code]
            if row < 55:
                non_object = tax_buckets[Akun.KategoriPajak.NON_OBJEK][code]
                final = tax_buckets[Akun.KategoriPajak.FINAL][code]
                taxable = value - non_object - final
                sheet[f'Q{row}'] = to_number(value)
                sheet[f'U{row}'] = to_number(non_object) if non_object else None
                sheet[f'Y{row}'] = to_number(final) if final else None
                sheet[f'AC{row}'] = to_number(taxable)
                sheet[f'AS{row}'] = to_number(taxable)
            else:
                sheet[f'U{row}'] = to_number(value)

        right_code = sheet[f'AC{row}'].value
        if right_code and str(right_code).isdigit():
            value = totals[str(right_code)]
            sheet[f'AS{row}'] = to_number(value)


def fill_l4(sheet, request):
    final_rows = iter(range(19, 33))
    non_object_rows = iter(range(44, 58))
    final_total = Decimal('0')
    non_object_total = Decimal('0')

    incomes = (
        Pendapatan.objects.select_related('id_jurnal__id_akun')
        .filter(status=Pendapatan.Status.VALID)
        .filter(id_jurnal__status_pembayaran=JurnalTransaksi.StatusPembayaran.PAID)
        .filter(
            Q(id_jurnal__paid_at__date__gte=request.period_start, id_jurnal__paid_at__date__lte=request.period_end)
            | Q(
                id_jurnal__paid_at__isnull=True,
                id_jurnal__tanggal_transaksi__gte=request.period_start,
                id_jurnal__tanggal_transaksi__lte=request.period_end,
            )
        )
        .order_by('id_jurnal__tanggal_transaksi')
    )
    for income in incomes:
        amount = income.id_jurnal.nominal
        category = income.kategori_pajak or income.id_jurnal.id_akun.kategori_pajak
        if category == Akun.KategoriPajak.FINAL:
            row = next(final_rows, None)
            if row is None:
                continue
            final_total += amount
            sheet[f'B{row}'] = row - 18
            sheet[f'D{row}'] = '-'
            sheet[f'H{row}'] = income.id_jurnal.keterangan or income.get_jenis_pendapatan_display()
            sheet[f'M{row}'] = income.id_jurnal.id_akun.kode_akun
            sheet[f'Q{row}'] = income.id_jurnal.id_akun.nama_akun
            write_currency_cell(sheet[f'X{row}'], amount)
            sheet[f'AF{row}'] = 0
            write_currency_cell(sheet[f'AI{row}'], Decimal('0'))
        elif category == Akun.KategoriPajak.NON_OBJEK:
            row = next(non_object_rows, None)
            if row is None:
                continue
            non_object_total += amount
            sheet[f'B{row}'] = row - 43
            sheet[f'D{row}'] = income.id_jurnal.id_akun.kode_akun
            sheet[f'J{row}'] = income.id_jurnal.id_akun.nama_akun
            sheet[f'U{row}'] = income.id_jurnal.keterangan or income.get_jenis_pendapatan_display()
            write_currency_cell(sheet[f'AG{row}'], amount)

    write_currency_cell(sheet['X33'], final_total)
    write_currency_cell(sheet['AI33'], Decimal('0'))
    write_currency_cell(sheet['AG58'], non_object_total)


def fill_l8(sheet, request, totals):
    gross_revenue = sum(totals[code] for code in ['4021', '4013', '4199', '4501', '4503', '4511', '4599'])
    taxable_income = max(totals['4800'], Decimal('0'))
    facility_cap = Decimal('4800000000')
    facility_ratio = Decimal('1') if gross_revenue <= facility_cap else facility_cap / gross_revenue if gross_revenue else Decimal('0')
    facility_taxable_income = taxable_income * facility_ratio
    non_facility_taxable_income = taxable_income - facility_taxable_income
    facility_tax = facility_taxable_income * request.corporate_tax_rate * Decimal('0.5')
    non_facility_tax = non_facility_taxable_income * request.corporate_tax_rate

    for cell, value in {
        'AC17': gross_revenue,
        'AC23': facility_taxable_income,
        'AC27': non_facility_taxable_income,
        'AC33': facility_tax,
        'AC38': non_facility_tax,
        'AC43': facility_tax + non_facility_tax,
    }.items():
        write_currency_cell(sheet[cell], value)


def to_number(value):
    return float(value.quantize(Decimal('0.01')))


def write_currency_cell(cell, value):
    cell.value = to_number(value)
    cell.number_format = '#,##0'

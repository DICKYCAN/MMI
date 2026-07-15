from io import BytesIO
from pathlib import Path

from .services import build_financial_position_report, build_profit_loss_report


TEMPLATE_PATH = Path(__file__).resolve().parent / 'templates' / 'coretax_l1d_template.xlsx'


PROFIT_LOSS_ROWS = {
    'pendapatan_jasa': 19,
    'pendapatan_event': 20,
    'pendapatan_sertifikasi': 21,
    'total_pendapatan': 22,
    'pendapatan_usaha_lainnya': 23,
    'sponsor_kegiatan': 24,
    'iuran_anggota': 25,
    'sponsor_umum': 26,
    'honorarium': 28,
    'honor_admin': 29,
    'honor_narasumber': 30,
    'honor_lembaga': 31,
    'transportasi': 32,
    'transportasi_pengurus': 33,
    'promosi': 34,
    'desain_logo_video': 35,
    'cetak_materi': 36,
    'sertifikat': 37,
    'promosi_kegiatan': 38,
    'sumbangan': 39,
    'beasiswa': 40,
    'karangan_bunga': 41,
    'bantuan_sumbangan': 42,
    'beban_lainnya': 43,
    'monthly_charge': 44,
    'administrasi_bank': 45,
    'pajak_bank': 46,
    'biaya_transfer': 47,
    'biaya_lain': 48,
    'total_beban_usaha': 49,
    'laba_usaha': 50,
    'pendapatan_bunga': 52,
    'bunga_bank': 53,
    'pendapatan_non_usaha_lainnya': 54,
    'pendapatan_non_usaha': 55,
    'beban_non_usaha': 58,
    'beban_non_usaha_lain': 57,
    'laba_non_usaha': 59,
    'laba_sebelum_pajak': 60,
}

FINANCIAL_POSITION_ROWS = {
    'cash': ('U', 69),
    'investment': ('U', 70),
    'inventory': ('U', 71),
    'other_current_asset': ('U', 72),
    'fixed_asset': ('U', 74),
    'long_term_investment': ('U', 75),
    'other_noncurrent_asset': ('U', 76),
    'total_assets': ('U', 77),
    'accrued_expense': ('AS', 69),
    'other_current_liability': ('AS', 70),
    'long_term_bank_debt': ('AS', 72),
    'lease_liability': ('AS', 73),
    'other_long_term_liability': ('AS', 74),
    'total_liabilities': ('AS', 75),
    'share_capital': ('AS', 77),
    'retained_earnings': ('AS', 78),
    'total_equity': ('AS', 79),
    'total_liabilities_equity': ('AS', 80),
}


def writable_cell(sheet, cell):
    target = sheet[cell]
    if target.__class__.__name__ != 'MergedCell':
        return target
    for merged_range in sheet.merged_cells.ranges:
        if cell in merged_range:
            return sheet.cell(merged_range.min_row, merged_range.min_col)
    return target


def set_value(sheet, cell, value):
    writable_cell(sheet, cell).value = value


def set_money(sheet, cell, value):
    target = writable_cell(sheet, cell)
    target.value = float(value)
    target.number_format = '#,##0'


def build_coretax_workbook(start_date, end_date):
    try:
        from openpyxl import load_workbook
    except ImportError as exc:
        raise RuntimeError('Dependency openpyxl belum tersedia. Jalankan pip install -r requirements.txt.') from exc

    workbook = load_workbook(TEMPLATE_PATH)
    sheet = workbook['L1D'] if 'L1D' in workbook.sheetnames else workbook.active
    profit_loss = build_profit_loss_report(start_date, end_date)
    position = build_financial_position_report(end_date, start_date=start_date)

    set_value(sheet, 'B7', f'Periode: {start_date:%d/%m/%Y} - {end_date:%d/%m/%Y}')
    set_value(sheet, 'AD63', f'Per tanggal: {end_date:%d/%m/%Y}')

    for key, row in PROFIT_LOSS_ROWS.items():
        value = profit_loss.get(key, 0)
        set_money(sheet, f'Q{row}', value)
        set_money(sheet, f'AS{row}', value)

    for key, (column, row) in FINANCIAL_POSITION_ROWS.items():
        set_money(sheet, f'{column}{row}', position.get(key, 0))

    stream = BytesIO()
    workbook.save(stream)
    stream.seek(0)
    return stream


def build_transactions_workbook(transactions, start_date, end_date):
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
        from openpyxl.utils import get_column_letter
    except ImportError as exc:
        raise RuntimeError('Dependency openpyxl belum tersedia. Jalankan pip install -r requirements.txt.') from exc

    workbook = Workbook()
    sheet = workbook.active
    sheet.title = 'Transaksi'

    dark_blue = '0B1F3A'
    gold = 'B9965B'
    light_blue = 'EAF1FB'
    light_gray = 'F6F7F9'
    border_color = 'D8DEE9'
    thin_border = Border(
        left=Side(style='thin', color=border_color),
        right=Side(style='thin', color=border_color),
        top=Side(style='thin', color=border_color),
        bottom=Side(style='thin', color=border_color),
    )

    sheet.merge_cells('A1:J1')
    sheet['A1'] = 'Daftar Transaksi Finance MMI'
    sheet['A1'].fill = PatternFill('solid', fgColor=dark_blue)
    sheet['A1'].font = Font(color='FFFFFF', bold=True, size=14)
    sheet['A1'].alignment = Alignment(vertical='center')
    sheet.row_dimensions[1].height = 26

    sheet.merge_cells('A2:J2')
    sheet['A2'] = f'Periode: {start_date:%d/%m/%Y} - {end_date:%d/%m/%Y}'
    sheet['A2'].fill = PatternFill('solid', fgColor=light_blue)
    sheet['A2'].font = Font(color='25324A', bold=True)

    headers = [
        'Tanggal',
        'Jenis',
        'Sumber',
        'Kode Akun',
        'Nama Akun',
        'Subkategori',
        'Deskripsi',
        'Nominal',
        'Referensi',
        'Auto',
    ]
    header_row = 4
    for column, header in enumerate(headers, start=1):
        cell = sheet.cell(header_row, column, header)
        cell.fill = PatternFill('solid', fgColor=gold)
        cell.font = Font(color='FFFFFF', bold=True)
        cell.alignment = Alignment(horizontal='center', vertical='center')
        cell.border = thin_border

    type_labels = {
        'income': 'Pemasukan',
        'expense': 'Pengeluaran',
        'adjustment': 'Penyesuaian',
    }
    source_labels = {
        'manual': 'Manual',
        'membership_payment': 'Membership',
        'event_payment': 'Event',
        'certification_payment': 'Sertifikasi',
    }

    total_income = 0
    total_expense = 0
    for row, transaction in enumerate(transactions, start=5):
        amount = float(transaction.amount)
        if transaction.transaction_type == 'income':
            total_income += amount
        elif transaction.transaction_type == 'expense':
            total_expense += amount

        values = [
            transaction.transaction_date,
            type_labels.get(transaction.transaction_type, transaction.transaction_type),
            source_labels.get(transaction.source, transaction.source),
            transaction.account.code,
            transaction.account.name,
            transaction.subcategory,
            transaction.description,
            amount,
            transaction.reference_id or '',
            'Ya' if transaction.is_auto_generated else 'Tidak',
        ]
        for column, value in enumerate(values, start=1):
            cell = sheet.cell(row, column, value)
            cell.border = thin_border
            cell.alignment = Alignment(vertical='top', wrap_text=column in {6, 7})
            if column == 1:
                cell.number_format = 'yyyy-mm-dd'
            if column == 8:
                cell.number_format = '#,##0'

    total_row = max(5, len(transactions) + 5)
    sheet.merge_cells(start_row=total_row, start_column=1, end_row=total_row, end_column=7)
    sheet.cell(total_row, 1, 'TOTAL NOMINAL').font = Font(bold=True)
    sheet.cell(total_row, 8, f'=SUM(H5:H{total_row - 1})' if transactions else 0)
    sheet.cell(total_row, 8).number_format = '#,##0'
    for column in range(1, 11):
        cell = sheet.cell(total_row, column)
        cell.fill = PatternFill('solid', fgColor=light_gray)
        cell.border = thin_border
        cell.font = Font(bold=True)

    summary_start = total_row + 3
    summary_rows = [
        ('Total Pemasukan', total_income),
        ('Total Pengeluaran', total_expense),
        ('Laba/Rugi Bersih', total_income - total_expense),
        ('Jumlah Transaksi', len(transactions)),
    ]
    for offset, (label, value) in enumerate(summary_rows):
        row = summary_start + offset
        sheet.cell(row, 1, label)
        sheet.cell(row, 2, value)
        sheet.cell(row, 1).fill = PatternFill('solid', fgColor=light_gray)
        sheet.cell(row, 1).font = Font(bold=True)
        sheet.cell(row, 2).number_format = '#,##0'
        sheet.cell(row, 1).border = thin_border
        sheet.cell(row, 2).border = thin_border

    widths = [13, 15, 18, 12, 26, 24, 40, 16, 24, 10]
    for index, width in enumerate(widths, start=1):
        sheet.column_dimensions[get_column_letter(index)].width = width
    sheet.freeze_panes = 'A5'
    sheet.auto_filter.ref = f'A4:J{max(4, total_row - 1)}'

    stream = BytesIO()
    workbook.save(stream)
    stream.seek(0)
    return stream


def export_filename(start_date, end_date):
    if start_date.year == end_date.year:
        period = str(end_date.year)
    else:
        period = f'{start_date:%Y%m%d}_{end_date:%Y%m%d}'
    return f'laporan_keuangan_mmi_{period}.xlsx'


def transactions_export_filename(start_date, end_date):
    return f'transaksi_finance_mmi_{start_date:%Y%m%d}_{end_date:%Y%m%d}.xlsx'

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


def export_filename(start_date, end_date):
    if start_date.year == end_date.year:
        period = str(end_date.year)
    else:
        period = f'{start_date:%Y%m%d}_{end_date:%Y%m%d}'
    return f'laporan_keuangan_mmi_{period}.xlsx'

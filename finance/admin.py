from django.contrib import admin

from .models import Akun, JurnalTransaksi, Pendapatan, Pengeluaran


@admin.register(Akun)
class AkunAdmin(admin.ModelAdmin):
    list_display = ('kode_akun', 'nama_akun', 'kategori_akun', 'kategori_pajak')
    list_filter = ('kategori_akun', 'kategori_pajak')
    search_fields = ('kode_akun', 'nama_akun')


@admin.register(JurnalTransaksi)
class JurnalTransaksiAdmin(admin.ModelAdmin):
    list_display = (
        'tanggal_transaksi',
        'jenis_transaksi',
        'id_akun',
        'nominal',
        'status_pembayaran',
        'metode_pembayaran',
        'paid_at',
    )
    list_filter = ('jenis_transaksi', 'status_pembayaran', 'metode_pembayaran', 'id_akun__kategori_akun')
    search_fields = ('id_akun__kode_akun', 'id_akun__nama_akun', 'keterangan', 'external_id', 'xendit_invoice_id')
    date_hierarchy = 'tanggal_transaksi'


@admin.register(Pendapatan)
class PendapatanAdmin(admin.ModelAdmin):
    list_display = ('jenis_pendapatan', 'kategori_pajak', 'id_jurnal', 'status', 'created_at')
    list_filter = ('jenis_pendapatan', 'kategori_pajak', 'status')
    search_fields = ('id_jurnal__keterangan', 'id_jurnal__id_akun__kode_akun')


@admin.register(Pengeluaran)
class PengeluaranAdmin(admin.ModelAdmin):
    list_display = ('jenis_pengeluaran', 'vendor', 'id_jurnal', 'created_at')
    search_fields = ('jenis_pengeluaran', 'vendor', 'catatan', 'id_jurnal__keterangan')

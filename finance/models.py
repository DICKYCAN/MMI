import uuid

from django.db import models


CALCULATED_ACCOUNT_CODES = {
    '4300',  # Laba Kotor
    '5400',  # Jumlah Beban Usaha
    '4500',  # Laba (Rugi) Usaha
    '4600',  # Jumlah Pendapatan Non Usaha
    '5500',  # Jumlah Beban Non Usaha
    '4700',  # Laba (Rugi) Non Usaha
    '4800',  # Laba (Rugi) Sebelum Pajak
    '1700',  # Jumlah Aset
    '2999',  # Jumlah Liabilitas
    '3299',  # Jumlah Ekuitas
    '3300',  # Jumlah Liabilitas dan Ekuitas
}


class Akun(models.Model):
    class KategoriAkun(models.TextChoices):
        ASET = 'aset', 'Aset'
        LIABILITAS = 'liabilitas', 'Liabilitas'
        EKUITAS = 'ekuitas', 'Ekuitas'
        PENDAPATAN = 'pendapatan', 'Pendapatan'
        BEBAN = 'beban', 'Beban'

    class KategoriPajak(models.TextChoices):
        NONE = 'none', 'Tidak Berlaku'
        OBJEK_TIDAK_FINAL = 'objek_tidak_final', 'Objek Pajak Tidak Final'
        FINAL = 'final', 'PPh Final'
        NON_OBJEK = 'non_objek', 'Bukan Objek Pajak'

    id_akun = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kode_akun = models.CharField(max_length=20, unique=True)
    nama_akun = models.CharField(max_length=255)
    kategori_akun = models.CharField(max_length=20, choices=KategoriAkun.choices)
    kategori_pajak = models.CharField(
        max_length=30,
        choices=KategoriPajak.choices,
        default=KategoriPajak.NONE,
    )

    class Meta:
        ordering = ('kode_akun',)

    def __str__(self):
        return f'{self.kode_akun} - {self.nama_akun}'

    @property
    def is_calculated(self):
        return self.kode_akun in CALCULATED_ACCOUNT_CODES


class JurnalTransaksi(models.Model):
    class JenisTransaksi(models.TextChoices):
        MEMBERSHIP = 'membership', 'Membership'
        EVENT = 'event', 'Event'
        SPONSORSHIP = 'sponsorship', 'Sponsorship'
        PENDAPATAN_MANUAL = 'pendapatan_manual', 'Pendapatan Manual'
        PENGELUARAN_MANUAL = 'pengeluaran_manual', 'Pengeluaran Manual'
        PENYESUAIAN = 'penyesuaian', 'Penyesuaian'

    class MetodePembayaran(models.TextChoices):
        XENDIT = 'xendit', 'Xendit'
        TRANSFER = 'transfer', 'Transfer'
        CASH = 'cash', 'Cash'
        MANUAL = 'manual', 'Manual'

    class StatusPembayaran(models.TextChoices):
        PENDING = 'pending', 'Pending'
        PAID = 'paid', 'Paid'
        FAILED = 'failed', 'Failed'
        EXPIRED = 'expired', 'Expired'
        REFUNDED = 'refunded', 'Refunded'

    id_jurnal = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    tanggal_transaksi = models.DateField()
    jenis_transaksi = models.CharField(max_length=30, choices=JenisTransaksi.choices)
    id_akun = models.ForeignKey(Akun, on_delete=models.PROTECT, related_name='jurnal_transaksi')
    nominal = models.DecimalField(max_digits=18, decimal_places=2)
    keterangan = models.TextField(blank=True)
    metode_pembayaran = models.CharField(
        max_length=20,
        choices=MetodePembayaran.choices,
        default=MetodePembayaran.MANUAL,
    )
    status_pembayaran = models.CharField(
        max_length=20,
        choices=StatusPembayaran.choices,
        default=StatusPembayaran.PENDING,
    )
    id_membership = models.ForeignKey(
        'membership.Membership',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='jurnal_transaksi',
    )
    id_event_registration = models.UUIDField(blank=True, null=True)
    external_id = models.CharField(max_length=120, blank=True)
    xendit_invoice_id = models.CharField(max_length=120, blank=True)
    paid_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-tanggal_transaksi', '-created_at')

    def __str__(self):
        return f'{self.tanggal_transaksi} - {self.id_akun.kode_akun} - {self.nominal}'


class Pendapatan(models.Model):
    class JenisPendapatan(models.TextChoices):
        MEMBERSHIP = 'membership', 'Membership'
        EVENT = 'event', 'Event'
        SPONSORSHIP = 'sponsorship', 'Sponsorship'
        LAIN_LAIN = 'pendapatan_lain_lain', 'Pendapatan Lain-lain'

    class Status(models.TextChoices):
        VALID = 'valid', 'Valid'
        VOID = 'void', 'Void'

    id_pendapatan = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    id_jurnal = models.OneToOneField(JurnalTransaksi, on_delete=models.CASCADE, related_name='pendapatan')
    jenis_pendapatan = models.CharField(max_length=30, choices=JenisPendapatan.choices)
    kategori_pajak = models.CharField(
        max_length=30,
        choices=Akun.KategoriPajak.choices,
        default=Akun.KategoriPajak.OBJEK_TIDAK_FINAL,
    )
    id_membership = models.ForeignKey(
        'membership.Membership',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='pendapatan',
    )
    id_event_registration = models.UUIDField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.VALID)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self):
        return f'{self.get_jenis_pendapatan_display()} - {self.id_jurnal.nominal}'


class Pengeluaran(models.Model):
    id_pengeluaran = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    id_jurnal = models.OneToOneField(JurnalTransaksi, on_delete=models.CASCADE, related_name='pengeluaran')
    jenis_pengeluaran = models.CharField(max_length=100)
    vendor = models.CharField(max_length=255, blank=True)
    bukti_transaksi = models.CharField(max_length=255, blank=True)
    catatan = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)

    def __str__(self):
        return f'{self.jenis_pengeluaran} - {self.id_jurnal.nominal}'

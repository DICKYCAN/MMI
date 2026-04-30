import uuid

from django.db import migrations, models
import django.db.models.deletion


def seed_l1d_accounts(apps, _schema_editor):
    Akun = apps.get_model('finance', 'Akun')
    kategori = {
        'aset': {
            '1101', '1122', '1123', '1124', '1125', '1131', '1181', '1200', '1401',
            '1421', '1422', '1423', '1499', '1501', '1521', '1522', '1551', '1599',
            '1600', '1601', '1611', '1651', '1658', '1698', '1700',
        },
        'liabilitas': {
            '2102', '2103', '2111', '2186', '2187', '2191', '2192', '2195', '2201',
            '2202', '2203', '2228', '2301', '2303', '2304', '2312', '2321', '2322',
            '2998', '2999', '3300',
        },
        'ekuitas': {'3102', '3120', '3200', '3297', '3298', '3299'},
        'pendapatan': {
            '4021', '4013', '4300', '4199', '4500', '4501', '4503', '4511', '4599',
            '4600', '4700', '4800',
        },
        'beban': {
            '5020', '5311', '5312', '5313', '5314', '5315', '5316', '5317', '5318',
            '5319', '5320', '5321', '5399', '5400', '5405', '5409', '5421', '5499',
            '5500',
        },
    }
    accounts = [
        ('4021', 'Pendapatan Jasa'),
        ('4013', 'Penyesuaian Penjualan'),
        ('5020', 'Biaya Pokok Jasa'),
        ('4300', 'Laba Kotor'),
        ('4199', 'Pendapatan Usaha Lainnya'),
        ('5311', 'Gaji, Tunjangan, Bonus, Honorarium, THR, dsb'),
        ('5312', 'Beban Imbalan Kerja Lainnya'),
        ('5313', 'Beban Transportasi'),
        ('5314', 'Beban Penyusutan dan Amortisasi'),
        ('5315', 'Beban Sewa'),
        ('5316', 'Beban Bunga'),
        ('5317', 'Beban Sehubungan dengan Jasa'),
        ('5318', 'Beban Penurunan Nilai'),
        ('5319', 'Beban Royalti'),
        ('5320', 'Beban Pemasaran atau Promosi'),
        ('5321', 'Beban Entertainment'),
        ('5399', 'Beban Usaha Lainnya'),
        ('5400', 'Jumlah Beban Usaha'),
        ('4500', 'Laba (Rugi) Usaha'),
        ('4501', 'Keuntungan Selisih Kurs'),
        ('4503', 'Keuntungan Penjualan Aset selain Persediaan'),
        ('4511', 'Pendapatan Bunga'),
        ('4599', 'Pendapatan Non Usaha Lainnya'),
        ('4600', 'Jumlah Pendapatan Non Usaha'),
        ('5405', 'Kerugian Penjualan Aset selain Persediaan'),
        ('5409', 'Sumbangan'),
        ('5421', 'Kerugian Selisih Kurs'),
        ('5499', 'Beban Non Usaha Lainnya'),
        ('5500', 'Jumlah Beban Non Usaha'),
        ('4700', 'Laba (Rugi) Non Usaha'),
        ('4800', 'Laba (Rugi) Sebelum Pajak'),
        ('1101', 'Kas dan Setara Kas'),
        ('2102', 'Utang Usaha - Pihak Ketiga'),
        ('1122', 'Piutang Usaha - Pihak Ketiga'),
        ('2103', 'Utang Usaha - Pihak yang Mempunyai Hubungan Istimewa'),
        ('1123', 'Piutang Usaha - Pihak yang Mempunyai Hubungan Istimewa'),
        ('2111', 'Utang Bunga'),
        ('1124', 'Piutang Lainnya - Pihak Ketiga'),
        ('2186', 'Liabilitas Kontrak'),
        ('1125', 'Piutang Lainnya - Pihak yang Mempunyai Hubungan Istimewa'),
        ('2187', 'Liabilitas Sewa Jangka Pendek'),
        ('1131', 'Cadangan kerugian penurunan nilai Aset Keuangan'),
        ('2191', 'Utang Pajak'),
        ('1181', 'Aset Kontrak'),
        ('2192', 'Utang Dividen'),
        ('1200', 'Investasi'),
        ('2195', 'Beban yang Masih Harus Dibayar'),
        ('1401', 'Persediaan'),
        ('2201', 'Utang Bank Jangka Pendek'),
        ('1421', 'Beban Dibayar di Muka'),
        ('2202', 'Utang Jangka Panjang yang Jatuh Tempo dalam Satu Tahun'),
        ('1422', 'Uang Muka'),
        ('2203', 'Pendapatan Diterima di Muka'),
        ('1423', 'Pajak Dibayar di Muka'),
        ('2228', 'Liabilitas Jangka Pendek Lainnya'),
        ('1499', 'Aset Lancar Lainnya'),
        ('2301', 'Utang Bank Jangka Panjang'),
        ('1501', 'Piutang Jangka Panjang'),
        ('2303', 'Utang Jangka Panjang - Pihak Ketiga'),
        ('1521', 'Aset tetap dan inventaris'),
        ('2304', 'Utang Jangka Panjang - Pihak yang Mempunyai Hubungan Istimewa'),
        ('1522', 'Dikurangi: Akumulasi penyusutan aset tetap dan inventaris'),
        ('2312', 'Liabilitas Sewa Jangka Panjang'),
        ('1551', 'Investasi pada Perusahaan Asosiasi, Ventura Bersama, dan Anak Perusahaan'),
        ('2321', 'Liabilitas Pajak Tangguhan'),
        ('1599', 'Investasi Jangka Panjang Lainnya'),
        ('2322', 'Liabilitas Imbalan Kerja'),
        ('1600', 'Aset Tak Berwujud'),
        ('2998', 'Liabilitas Jangka Panjang Lainnya'),
        ('1601', 'Dikurangi: Akumulasi Amortisasi - Aset Tak Berwujud'),
        ('2999', 'Jumlah Liabilitas'),
        ('1611', 'Aset Pajak Tangguhan'),
        ('1651', 'Klaim atas Pengembalian Pajak'),
        ('3102', 'Modal Saham'),
        ('1658', 'Cadangan Kerugian Penurunan Nilai - Aset Tidak Lancar'),
        ('3120', 'Tambahan Modal Disetor'),
        ('1698', 'Aset Tidak Lancar Lainnya'),
        ('3200', 'Laba Ditahan'),
        ('1700', 'Jumlah Aset'),
        ('3297', 'Pendapatan Komprehensif Lainnya'),
        ('3298', 'Ekuitas Lainnya'),
        ('3299', 'Jumlah Ekuitas'),
        ('3300', 'Jumlah Liabilitas dan Ekuitas'),
    ]
    for code, name in accounts:
        account_category = next((key for key, codes in kategori.items() if code in codes), 'aset')
        tax_category = 'objek_tidak_final' if account_category == 'pendapatan' else 'none'
        Akun.objects.update_or_create(
            kode_akun=code,
            defaults={
                'nama_akun': name,
                'kategori_akun': account_category,
                'kategori_pajak': tax_category,
            },
        )


def remove_l1d_accounts(apps, _schema_editor):
    Akun = apps.get_model('finance', 'Akun')
    Akun.objects.filter(kode_akun__in=[
        '4021', '4013', '5020', '4300', '4199', '5311', '5312', '5313', '5314',
        '5315', '5316', '5317', '5318', '5319', '5320', '5321', '5399', '5400',
        '4500', '4501', '4503', '4511', '4599', '4600', '5405', '5409', '5421',
        '5499', '5500', '4700', '4800', '1101', '2102', '1122', '2103', '1123',
        '2111', '1124', '2186', '1125', '2187', '1131', '2191', '1181', '2192',
        '1200', '2195', '1401', '2201', '1421', '2202', '1422', '2203', '1423',
        '2228', '1499', '2301', '1501', '2303', '1521', '2304', '1522', '2312',
        '1551', '2321', '1599', '2322', '1600', '2998', '1601', '2999', '1611',
        '1651', '3102', '1658', '3120', '1698', '3200', '1700', '3297', '3298',
        '3299', '3300',
    ]).delete()


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        ('membership', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='Akun',
            fields=[
                ('id_akun', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('kode_akun', models.CharField(max_length=20, unique=True)),
                ('nama_akun', models.CharField(max_length=255)),
                ('kategori_akun', models.CharField(choices=[('aset', 'Aset'), ('liabilitas', 'Liabilitas'), ('ekuitas', 'Ekuitas'), ('pendapatan', 'Pendapatan'), ('beban', 'Beban')], max_length=20)),
                ('kategori_pajak', models.CharField(choices=[('none', 'Tidak Berlaku'), ('objek_tidak_final', 'Objek Pajak Tidak Final'), ('final', 'PPh Final'), ('non_objek', 'Bukan Objek Pajak')], default='none', max_length=30)),
            ],
            options={
                'ordering': ('kode_akun',),
            },
        ),
        migrations.CreateModel(
            name='JurnalTransaksi',
            fields=[
                ('id_jurnal', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('tanggal_transaksi', models.DateField()),
                ('jenis_transaksi', models.CharField(choices=[('membership', 'Membership'), ('event', 'Event'), ('sponsorship', 'Sponsorship'), ('pendapatan_manual', 'Pendapatan Manual'), ('pengeluaran_manual', 'Pengeluaran Manual'), ('penyesuaian', 'Penyesuaian')], max_length=30)),
                ('nominal', models.DecimalField(decimal_places=2, max_digits=18)),
                ('keterangan', models.TextField(blank=True)),
                ('metode_pembayaran', models.CharField(choices=[('xendit', 'Xendit'), ('transfer', 'Transfer'), ('cash', 'Cash'), ('manual', 'Manual')], default='manual', max_length=20)),
                ('status_pembayaran', models.CharField(choices=[('pending', 'Pending'), ('paid', 'Paid'), ('failed', 'Failed'), ('expired', 'Expired'), ('refunded', 'Refunded')], default='pending', max_length=20)),
                ('id_event_registration', models.UUIDField(blank=True, null=True)),
                ('external_id', models.CharField(blank=True, max_length=120)),
                ('xendit_invoice_id', models.CharField(blank=True, max_length=120)),
                ('paid_at', models.DateTimeField(blank=True, null=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('id_akun', models.ForeignKey(on_delete=django.db.models.deletion.PROTECT, related_name='jurnal_transaksi', to='finance.akun')),
                ('id_membership', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='jurnal_transaksi', to='membership.membership')),
            ],
            options={
                'ordering': ('-tanggal_transaksi', '-created_at'),
            },
        ),
        migrations.CreateModel(
            name='Pendapatan',
            fields=[
                ('id_pendapatan', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('jenis_pendapatan', models.CharField(choices=[('membership', 'Membership'), ('event', 'Event'), ('sponsorship', 'Sponsorship'), ('pendapatan_lain_lain', 'Pendapatan Lain-lain')], max_length=30)),
                ('kategori_pajak', models.CharField(choices=[('none', 'Tidak Berlaku'), ('objek_tidak_final', 'Objek Pajak Tidak Final'), ('final', 'PPh Final'), ('non_objek', 'Bukan Objek Pajak')], default='objek_tidak_final', max_length=30)),
                ('id_event_registration', models.UUIDField(blank=True, null=True)),
                ('status', models.CharField(choices=[('valid', 'Valid'), ('void', 'Void')], default='valid', max_length=20)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('id_jurnal', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='pendapatan', to='finance.jurnaltransaksi')),
                ('id_membership', models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='pendapatan', to='membership.membership')),
            ],
            options={
                'ordering': ('-created_at',),
            },
        ),
        migrations.CreateModel(
            name='Pengeluaran',
            fields=[
                ('id_pengeluaran', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('jenis_pengeluaran', models.CharField(max_length=100)),
                ('vendor', models.CharField(blank=True, max_length=255)),
                ('bukti_transaksi', models.CharField(blank=True, max_length=255)),
                ('catatan', models.TextField(blank=True)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('id_jurnal', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='pengeluaran', to='finance.jurnaltransaksi')),
            ],
            options={
                'ordering': ('-created_at',),
            },
        ),
        migrations.RunPython(seed_l1d_accounts, remove_l1d_accounts),
    ]

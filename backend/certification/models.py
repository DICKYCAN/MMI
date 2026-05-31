import uuid
from django.db import models
from django.conf import settings

from config.media_paths import certification_cover_upload_to
from config.supabase_storage import get_public_media_storage


class Certification(models.Model):
    EDUCATION_CHOICES = [
        ('SMA/SMK', 'SMA/SMK'), ('D3', 'D3'), ('D4', 'D4'),
        ('S1', 'S1'), ('S2', 'S2'), ('S3', 'S3'),
    ]

    id_program = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    cover_image = models.ImageField(upload_to=certification_cover_upload_to, storage=get_public_media_storage, blank=True, null=True)
    min_education = models.CharField(max_length=10, choices=EDUCATION_CHOICES, default='D3')
    min_experience_years = models.PositiveIntegerField(default=0)
    required_docs = models.JSONField(default=list)
    assessment_methods = models.JSONField(default=list)
    estimated_cost = models.PositiveIntegerField(default=0)
    member_price = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    nonmember_price = models.DecimalField(max_digits=20, decimal_places=2, default=0)
    whatsapp_group_link = models.URLField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Registration(models.Model):
    STATUS_CHOICES = [
        ('menunggu', 'Menunggu Verifikasi'),
        ('revisi', 'Revisi Dokumen'),
        ('lulus_admin', 'Lulus Administrasi'),
        ('kompeten', 'Kompeten'),
        ('belum_kompeten', 'Belum Kompeten'),
        ('selesai', 'Selesai'),
    ]

    id_pendaftaran = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    id_user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='certification_registrations')
    id_program = models.ForeignKey(Certification, on_delete=models.PROTECT, related_name='registrations')
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='menunggu')
    tanggal_daftar = models.DateTimeField(auto_now_add=True)
    paid = models.BooleanField(default=False)
    payment_status = models.CharField(max_length=30, default='pending_payment')
    transaction_id = models.CharField(max_length=100, blank=True, null=True)
    payment_url = models.URLField(blank=True, null=True)

    nama_lengkap = models.CharField(max_length=255, blank=True)
    nik = models.CharField(max_length=50, blank=True)
    jenis_kelamin = models.CharField(max_length=20, blank=True)
    tempat_lahir = models.CharField(max_length=100, blank=True)
    tanggal_lahir = models.DateField(null=True, blank=True)
    kebangsaan = models.CharField(max_length=50, blank=True)
    nomor_hp = models.CharField(max_length=30, blank=True)
    alamat = models.TextField(blank=True)
    pendidikan_terakhir = models.CharField(max_length=20, blank=True)

    perusahaan = models.CharField(max_length=255, blank=True)
    alamat_perusahaan = models.TextField(blank=True)
    telepon_perusahaan = models.CharField(max_length=30, blank=True)
    email_perusahaan = models.EmailField(blank=True)
    jabatan = models.CharField(max_length=100, blank=True)

    riwayat_pelatihan = models.JSONField(default=list)
    riwayat_kerja = models.JSONField(default=list)

    doc_ktp = models.FileField(upload_to='cert_docs/ktp/', blank=True, null=True)
    doc_ijazah = models.FileField(upload_to='cert_docs/ijazah/', blank=True, null=True)
    doc_foto = models.ImageField(upload_to='cert_docs/foto/', blank=True, null=True)
    doc_cv = models.FileField(upload_to='cert_docs/cv/', blank=True, null=True)
    extra_docs = models.JSONField(default=list)
    assessment_result_file = models.FileField(upload_to='cert_docs/assessment_results/', blank=True, null=True)

    catatan_admin = models.TextField(blank=True)

    def __str__(self):
        return f"{self.id_user} - {self.id_program.title} ({self.status})"


class Certificate(models.Model):
    id_sertifikat = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    id_pendaftaran = models.OneToOneField(Registration, on_delete=models.CASCADE, related_name='certificate')
    nomor = models.CharField(max_length=100, unique=True)
    tanggal_terbit = models.DateField()
    file = models.FileField(upload_to='cert_docs/sertifikat/', blank=True, null=True)

    def __str__(self):
        return self.nomor

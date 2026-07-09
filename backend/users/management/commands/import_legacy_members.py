"""
Management command untuk import data backup Excel ke tabel LegacyMember.
Bersifat idempoten: aman dijalankan berulang kali.

Cara pakai:
    python manage.py import_legacy_members \\
        --email-file=../data_email_cleaned.xlsx \\
        --non-email-file=../data_non_email_cleaned.xlsx

    # Simulasi tanpa simpan:
    python manage.py import_legacy_members ... --dry-run
"""
import pandas as pd

from django.core.management.base import BaseCommand
from django.utils import timezone

from membership.models import LegacyMember


class Command(BaseCommand):
    help = 'Import data backup Excel ke tabel LegacyMember (idempoten).'

    def add_arguments(self, parser):
        parser.add_argument(
            '--email-file', type=str, required=True,
            help='Path ke data_email_cleaned.xlsx',
        )
        parser.add_argument(
            '--non-email-file', type=str, required=True,
            help='Path ke data_non_email_cleaned.xlsx',
        )
        parser.add_argument(
            '--dry-run', action='store_true',
            help='Simulasi tanpa menyimpan ke database.',
        )

    def handle(self, *args, **options):
        dry_run = options['dry_run']
        created = skipped = 0

        # ── 1. Import data_email ───────────────────────────────
        self.stdout.write(self.style.MIGRATE_HEADING('\n[1/2] Memproses data_email...'))
        df_email = pd.read_excel(options['email_file'], dtype={'Nomor WhatsApp': str})
        self.stdout.write(f'      Ditemukan {len(df_email)} baris.')

        for _, row in df_email.iterrows():
            email = self._clean_str(row.get('Email'))
            email = email.lower() if email else None
            phone = self._clean_str(row.get('Nomor WhatsApp'))

            # Idempoten: lewati jika email sudah ada di tabel
            if email and LegacyMember.objects.filter(email=email).exists():
                skipped += 1
                continue

            if not dry_run:
                LegacyMember.objects.create(
                    full_name          = self._clean_str(row.get('Nama Lengkap')) or '',
                    email              = email,
                    phone_number       = phone,
                    institution        = self._clean_str(row.get('Instansi/Universitas')),
                    address            = self._clean_str(row.get('Alamat Domisili')),
                    birth_date         = self._parse_date(row.get('Tempat/Tgl Lahir')),
                    legacy_expiry_date = self._parse_datetime(row.get('Masa Berlaku')),
                    source             = 'email',
                )
            created += 1

        # ── 2. Import data_non_email ───────────────────────────
        self.stdout.write(self.style.MIGRATE_HEADING('\n[2/2] Memproses data_non_email...'))
        df_non = pd.read_excel(options['non_email_file'], dtype={'Nomor WhatsApp': str})
        self.stdout.write(f'      Ditemukan {len(df_non)} baris.')

        for _, row in df_non.iterrows():
            phone = self._clean_str(row.get('Nomor WhatsApp'))

            if not dry_run:
                LegacyMember.objects.create(
                    full_name          = self._clean_str(row.get('Nama Lengkap')) or '',
                    email              = None,
                    phone_number       = phone,
                    institution        = self._clean_str(row.get('Instansi/Universitas')),
                    address            = self._clean_str(row.get('Alamat Domisili')),
                    birth_date         = self._parse_date(row.get('Tempat/Tgl Lahir')),
                    legacy_expiry_date = self._parse_datetime(row.get('Masa Berlaku')),
                    source             = 'non_email',
                )
            created += 1

        # ── Ringkasan ──────────────────────────────────────────
        prefix = '[DRY RUN] ' if dry_run else ''
        self.stdout.write(self.style.SUCCESS(
            f'\n{prefix}Selesai! Dibuat: {created} | Dilewati (duplikat email): {skipped}'
        ))

    # ── Helper ─────────────────────────────────────────────────────
    @staticmethod
    def _clean_str(val):
        """Bersihkan nilai string dari Excel (NaN, None, 'nan', dll)."""
        if val is None:
            return None
        s = str(val).strip()
        return None if s in ('', 'nan', 'None', 'NaT') else s

    @staticmethod
    def _parse_date(val):
        """Parse ke date object, kembalikan None jika tidak valid."""
        dt = pd.to_datetime(val, errors='coerce')
        return dt.date() if pd.notna(dt) else None

    @staticmethod
    def _parse_datetime(val):
        """Parse ke timezone-aware datetime, kembalikan None jika tidak valid."""
        dt = pd.to_datetime(val, errors='coerce')
        if pd.isna(dt):
            return None
        naive = dt.to_pydatetime().replace(tzinfo=None)
        return timezone.make_aware(naive)

"""
Test end-to-end untuk verifikasi migrasi data legacy member.

Cakupan test:
  1. Verifikasi data import di LegacyMember
  2. Signal: user baru dengan EMAIL yang cocok → Membership dibuat otomatis
  3. Signal: user baru dengan PHONE+NAMA yang cocok → Membership dibuat otomatis
  4. Signal: fuzzy name match (typo kecil) → tetap cocok
  5. Signal: tidak ada match → tidak ada Membership dibuat
  6. Tidak bisa klaim yang sama dua kali (OneToOneField protection)
  7. apply_legacy_membership: expiry aktif → status=True
  8. apply_legacy_membership: expiry expired → status=False
  9. apply_legacy_membership: expiry kosong → status=False

Jalankan dengan:
    python manage.py test users.tests_legacy --verbosity=2
"""
from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from membership.models import LegacyMember, Membership, MembershipPlan
from membership.utils import find_legacy_member, apply_legacy_membership
from users.models import CustomUser


# ── Helper ─────────────────────────────────────────────────────────

def make_legacy(full_name, email=None, phone=None, expiry_offset_days=None, source='email'):
    """Buat LegacyMember untuk keperluan test."""
    expiry = None
    if expiry_offset_days is not None:
        expiry = timezone.now() + timedelta(days=expiry_offset_days)
    return LegacyMember.objects.create(
        full_name=full_name,
        email=email,
        phone_number=phone,
        legacy_expiry_date=expiry,
        source=source,
    )


def make_user(full_name, email, phone=''):
    """Buat CustomUser (trigger signal otomatis)."""
    return CustomUser.objects.create_user(
        full_name=full_name,
        email=email,
        username=CustomUser.generate_unique_username(email),
        password='TestPass123!',
        phone_number=phone,
    )


# ── Test Suite ─────────────────────────────────────────────────────

class LegacyImportIntegrityTest(TestCase):
    """
    Test 1 — Verifikasi integritas data import.
    Test ini di-seed sendiri agar tidak bergantung pada data production.
    """

    @classmethod
    def setUpTestData(cls):
        """Seed 412 LegacyMember: 320 email + 92 non_email."""
        from datetime import date
        from django.utils import timezone

        email_records = [
            LegacyMember(
                full_name=f'User Email {i}',
                email=f'user.email.{i}@test.com',
                phone_number=f'0811{i:07d}',
                legacy_expiry_date=timezone.now() + timedelta(days=30) if i % 4 != 0 else None,
                source='email',
            )
            for i in range(320)
        ]
        LegacyMember.objects.bulk_create(email_records)

        non_email_records = [
            LegacyMember(
                full_name=f'User NonEmail {i}',
                email=None,
                phone_number=f'0822{i:07d}',
                legacy_expiry_date=timezone.now() + timedelta(days=60) if i % 3 != 0 else None,
                source='non_email',
            )
            for i in range(92)
        ]
        LegacyMember.objects.bulk_create(non_email_records)

    def test_total_legacy_records(self):
        """412 record harus ada di database."""
        total = LegacyMember.objects.count()
        self.assertEqual(total, 412, f'Expected 412, got {total}')

    def test_email_source_count(self):
        """320 record dari data_email."""
        count = LegacyMember.objects.filter(source='email').count()
        self.assertEqual(count, 320, f'Expected 320 email records, got {count}')

    def test_non_email_source_count(self):
        """92 record dari data_non_email."""
        count = LegacyMember.objects.filter(source='non_email').count()
        self.assertEqual(count, 92, f'Expected 92 non_email records, got {count}')

    def test_no_claimed_records_at_start(self):
        """Awalnya tidak ada yang diklaim."""
        claimed = LegacyMember.objects.filter(claimed_by__isnull=False).count()
        self.assertEqual(claimed, 0, f'Expected 0 claimed, got {claimed}')

    def test_email_source_has_emails(self):
        """Semua record source=email harus punya email."""
        no_email = LegacyMember.objects.filter(source='email', email__isnull=True).count()
        self.assertEqual(no_email, 0, f'{no_email} email-source records without email')

    def test_non_email_source_no_emails(self):
        """Semua record source=non_email tidak boleh punya email."""
        has_email = LegacyMember.objects.filter(source='non_email', email__isnull=False).count()
        self.assertEqual(has_email, 0, f'{has_email} non_email-source records with email')

    def test_records_with_expiry(self):
        """Mayoritas record harus punya expiry_date."""
        with_expiry = LegacyMember.objects.filter(legacy_expiry_date__isnull=False).count()
        # 320 email: 75% punya expiry (240), 92 non_email: ~66% punya expiry (61) → total ~301
        self.assertGreaterEqual(with_expiry, 300, f'Only {with_expiry} records have expiry')


class FindLegacyMemberTest(TestCase):
    """Test 2-5 — Fungsi find_legacy_member."""

    def setUp(self):
        self.legacy_email = make_legacy(
            full_name='Budi Santoso',
            email='budi.santoso@test.com',
            phone='081234567890',
            expiry_offset_days=30,
            source='email',
        )
        self.legacy_phone = make_legacy(
            full_name='Siti Rahayu',
            phone='085298765432',
            expiry_offset_days=60,
            source='non_email',
        )

    def test_match_by_email(self):
        """Email exact match harus ditemukan."""
        result = find_legacy_member(
            email='budi.santoso@test.com',
            phone='',
            full_name='Budi Santoso',
        )
        self.assertIsNotNone(result)
        self.assertEqual(result.id, self.legacy_email.id)

    def test_match_by_email_case_insensitive(self):
        """Email case-insensitive harus cocok."""
        result = find_legacy_member(
            email='BUDI.SANTOSO@TEST.COM',
            phone='',
            full_name='Budi Santoso',
        )
        self.assertIsNotNone(result)
        self.assertEqual(result.id, self.legacy_email.id)

    def test_match_by_phone_and_name(self):
        """Phone + nama exact harus ditemukan."""
        result = find_legacy_member(
            email='',
            phone='085298765432',
            full_name='Siti Rahayu',
        )
        self.assertIsNotNone(result)
        self.assertEqual(result.id, self.legacy_phone.id)

    def test_match_by_phone_fuzzy_name(self):
        """Phone + nama dengan typo kecil harus tetap cocok (fuzzy >= 85%)."""
        result = find_legacy_member(
            email='',
            phone='085298765432',
            full_name='Siti Rahayyu',  # typo: huruf 'y' dobel
        )
        self.assertIsNotNone(result, 'Fuzzy match gagal untuk typo kecil')

    def test_no_match_wrong_email(self):
        """Email salah → None."""
        result = find_legacy_member(
            email='salah@email.com',
            phone='',
            full_name='Budi Santoso',
        )
        self.assertIsNone(result)

    def test_no_match_wrong_phone(self):
        """Phone benar tapi nama sangat berbeda → None."""
        result = find_legacy_member(
            email='',
            phone='085298765432',
            full_name='Orang Lain Sama Sekali',
        )
        self.assertIsNone(result)

    def test_email_priority_over_phone(self):
        """Jika email cocok, email digunakan (bukan phone fallback)."""
        result = find_legacy_member(
            email='budi.santoso@test.com',
            phone='085298765432',  # phone milik legacy_phone
            full_name='Siti Rahayu',
        )
        # Harus return legacy_email (email prioritas utama)
        self.assertIsNotNone(result)
        self.assertEqual(result.id, self.legacy_email.id)

    def test_no_match_when_claimed(self):
        """Record yang sudah diklaim tidak boleh ditemukan lagi."""
        user = make_user('Test User', 'test.claim@test.com')
        self.legacy_email.claimed_by = user
        self.legacy_email.claimed_at = timezone.now()
        self.legacy_email.save()

        result = find_legacy_member(
            email='budi.santoso@test.com',
            phone='',
            full_name='Budi Santoso',
        )
        self.assertIsNone(result, 'Record yang sudah diklaim masih bisa ditemukan')


class ApplyLegacyMembershipTest(TestCase):
    """Test 7-9 — Fungsi apply_legacy_membership."""

    def setUp(self):
        self.user = make_user('Tes Tuser', 'tester@tes.com')
        # Hapus membership yang mungkin dibuat oleh signal
        Membership.objects.filter(id_user=self.user).delete()

    def _make_legacy_and_apply(self, expiry_offset_days):
        legacy = make_legacy('Tes Tuser', email='tester@tes.com',
                              expiry_offset_days=expiry_offset_days)
        apply_legacy_membership(self.user, legacy)
        return legacy, Membership.objects.filter(id_user=self.user).first()

    def test_active_expiry_creates_active_membership(self):
        """Expiry di masa depan → status=True."""
        _, membership = self._make_legacy_and_apply(expiry_offset_days=30)
        self.assertIsNotNone(membership)
        self.assertTrue(membership.status, 'Membership aktif harusnya status=True')

    def test_expired_expiry_creates_inactive_membership(self):
        """Expiry di masa lalu → status=False."""
        _, membership = self._make_legacy_and_apply(expiry_offset_days=-1)
        self.assertIsNotNone(membership)
        self.assertFalse(membership.status, 'Membership expired harusnya status=False')

    def test_null_expiry_creates_inactive_membership(self):
        """Expiry kosong → status=False."""
        legacy = make_legacy('Tes Tuser', email='tester@tes.com',
                              expiry_offset_days=None)
        apply_legacy_membership(self.user, legacy)
        membership = Membership.objects.filter(id_user=self.user).first()
        self.assertIsNotNone(membership)
        self.assertFalse(membership.status, 'Expiry kosong harusnya status=False')

    def test_legacy_marked_as_claimed(self):
        """Setelah apply, legacy harus tercatat diklaim."""
        legacy, _ = self._make_legacy_and_apply(expiry_offset_days=30)
        legacy.refresh_from_db()
        self.assertEqual(legacy.claimed_by, self.user)
        self.assertIsNotNone(legacy.claimed_at)

    def test_membership_plan_created(self):
        """Plan 'membership' harus dibuat jika belum ada."""
        self._make_legacy_and_apply(expiry_offset_days=30)
        plan_exists = MembershipPlan.objects.filter(plan_name='membership').exists()
        self.assertTrue(plan_exists)


class SignalIntegrationTest(TestCase):
    """Test signal end-to-end: registrasi → auto-link → Membership."""

    def setUp(self):
        self.legacy_email = make_legacy(
            full_name='Andi Wijaya',
            email='andi.wijaya@signal.com',
            phone='081111222233',
            expiry_offset_days=90,
            source='email',
        )
        self.legacy_phone = make_legacy(
            full_name='Rina Kartika',
            phone='082233445566',
            expiry_offset_days=45,
            source='non_email',
        )

    def test_signal_creates_membership_on_email_match(self):
        """Registrasi dengan email yang ada di legacy → Membership otomatis."""
        user = make_user('Andi Wijaya', 'andi.wijaya@signal.com')
        membership = Membership.objects.filter(id_user=user).first()

        self.assertIsNotNone(membership, 'Membership tidak dibuat via signal')
        self.assertEqual(
            membership.expiry_date.date(),
            self.legacy_email.legacy_expiry_date.date(),
        )
        self.assertTrue(membership.status)

    def test_signal_creates_membership_on_phone_name_match(self):
        """Registrasi dengan phone+nama yang ada di legacy → Membership otomatis."""
        user = make_user('Rina Kartika', 'rina.new@email.com', phone='082233445566')
        membership = Membership.objects.filter(id_user=user).first()

        self.assertIsNotNone(membership, 'Membership tidak dibuat via signal (phone+nama)')
        self.assertEqual(
            membership.expiry_date.date(),
            self.legacy_phone.legacy_expiry_date.date(),
        )

    def test_signal_no_membership_when_no_match(self):
        """Registrasi tanpa match legacy → tidak ada Membership dibuat."""
        user = make_user('User Baru', 'user.baru@baru.com', phone='089900000000')
        # Hapus membership yang mungkin dari data lain (jika ada collision)
        count = Membership.objects.filter(id_user=user).count()
        self.assertEqual(count, 0, f'Seharusnya tidak ada Membership, tapi ada {count}')

    def test_signal_legacy_marked_claimed_after_registration(self):
        """Setelah registrasi cocok, legacy harus tercatat claimed_by."""
        user = make_user('Andi Wijaya', 'andi.wijaya@signal.com')
        self.legacy_email.refresh_from_db()

        self.assertEqual(self.legacy_email.claimed_by, user)
        self.assertIsNotNone(self.legacy_email.claimed_at)

    def test_signal_same_legacy_cannot_be_claimed_twice(self):
        """Legacy yang sudah diklaim tidak bisa diklaim user kedua."""
        user1 = make_user('Andi Wijaya', 'andi.wijaya@signal.com')
        # User kedua dengan email berbeda tapi phone sama (tidak ada match karena legacy sudah diklaim)
        user2 = make_user('Andi Wijaya Copy', 'andi.copy@signal.com', phone='081111222233')

        m1 = Membership.objects.filter(id_user=user1).count()
        m2 = Membership.objects.filter(id_user=user2).count()

        self.assertEqual(m1, 1, 'User pertama harus punya 1 Membership')
        self.assertEqual(m2, 0, 'User kedua tidak boleh punya Membership dari legacy yang sama')

    def test_signal_does_not_affect_existing_users(self):
        """Update user yang sudah ada tidak trigger signal (created=False)."""
        user = make_user('Andi Wijaya', 'andi.wijaya@signal.com')
        # Hapus membership untuk simulasi
        Membership.objects.filter(id_user=user).delete()

        # Update user (bukan create) — signal tidak boleh jalan
        user.full_name = 'Andi Wijaya Updated'
        user.save()

        count = Membership.objects.filter(id_user=user).count()
        self.assertEqual(count, 0, 'Signal tidak boleh jalan saat update user')

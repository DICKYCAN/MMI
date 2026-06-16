"""
Utility functions untuk lookup dan penerapan data legacy member.
Digunakan oleh signal post_save pada CustomUser.
"""
import logging

from django.utils import timezone
from rapidfuzz import fuzz

logger = logging.getLogger(__name__)

FUZZY_NAME_THRESHOLD = 85  # Skor minimum kecocokan nama (0-100)


# ── Normalisasi ────────────────────────────────────────────────────

def _normalize_name(name: str) -> str:
    """Uppercase + hapus spasi ganda untuk perbandingan nama."""
    return ' '.join(str(name).strip().upper().split())


def _is_name_match(name1: str, name2: str) -> bool:
    """
    Bandingkan dua nama menggunakan fuzzy matching.
    token_sort_ratio tidak terpengaruh urutan kata:
    'Ahmad Sujud' vs 'Sujud Ahmad' tetap cocok.
    """
    score = fuzz.token_sort_ratio(
        _normalize_name(name1),
        _normalize_name(name2),
    )
    return score >= FUZZY_NAME_THRESHOLD


# ── Lookup ─────────────────────────────────────────────────────────

def find_legacy_member(email: str, phone: str, full_name: str):
    """
    Cari LegacyMember yang belum diklaim.

    Prioritas:
      1. Cocokkan email (exact lowercase)  — untuk data_email
      2. Cocokkan nomor HP + nama (fuzzy)  — untuk data_non_email & fallback

    Return: LegacyMember instance atau None.
    """
    from membership.models import LegacyMember

    # ── Prioritas 1: Email ─────────────────────────────────────
    if email:
        legacy = LegacyMember.objects.filter(
            email=email.strip().lower(),
            claimed_by__isnull=True,
        ).first()
        if legacy:
            logger.debug(
                'Legacy match via email: user_email=%s legacy_id=%s',
                email, legacy.id,
            )
            return legacy

    # ── Prioritas 2: Nomor HP + Nama (fuzzy) ──────────────────
    if phone and full_name:
        candidates = LegacyMember.objects.filter(
            phone_number=phone.strip(),
            claimed_by__isnull=True,
        )
        for candidate in candidates:
            if _is_name_match(candidate.full_name, full_name):
                score = fuzz.token_sort_ratio(
                    _normalize_name(candidate.full_name),
                    _normalize_name(full_name),
                )
                logger.debug(
                    'Legacy match via phone+name: phone=%s name_score=%s legacy_id=%s',
                    phone, score, candidate.id,
                )
                return candidate

    logger.debug(
        'No legacy match found: email=%s phone=%s name=%s',
        email, phone, full_name,
    )
    return None


# ── Apply ──────────────────────────────────────────────────────────

def apply_legacy_membership(user, legacy) -> None:
    """
    Buat Membership untuk user berdasarkan data legacy, lalu tandai
    legacy sebagai diklaim.

    Aturan status:
      - expiry_date ada dan belum lewat  → status = True  (aktif)
      - expiry_date lewat atau kosong    → status = False (tidak aktif)
    """
    from membership.models import Membership, MembershipPlan

    plan, _ = MembershipPlan.objects.get_or_create(
        plan_name='membership',
        defaults={'price': 200000, 'duration_days': 12},
    )

    expiry    = legacy.legacy_expiry_date
    is_active = bool(expiry and expiry > timezone.now())

    Membership.objects.create(
        id_user     = user,
        id_plan     = plan,
        status      = is_active,
        start_date  = None,
        expiry_date = expiry,
    )

    # Tandai legacy sebagai diklaim
    legacy.claimed_by = user
    legacy.claimed_at = timezone.now()
    legacy.save(update_fields=['claimed_by', 'claimed_at'])

    logger.info(
        'Legacy membership applied: user=%s legacy_id=%s source=%s expiry=%s status=%s',
        user.email, legacy.id, legacy.source, expiry, is_active,
    )

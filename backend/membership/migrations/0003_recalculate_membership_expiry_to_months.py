from calendar import monthrange

from django.db import migrations
from django.utils import timezone


def add_months(value, months):
    if months <= 0:
        return value

    total_months = (value.month - 1) + months
    year = value.year + (total_months // 12)
    month = (total_months % 12) + 1
    day = min(value.day, monthrange(year, month)[1])
    return value.replace(year=year, month=month, day=day)


def recalculate_membership_expiry(apps, schema_editor):
    Membership = apps.get_model('membership', 'Membership')

    now = timezone.now()

    for membership in Membership.objects.select_related('id_plan').filter(start_date__isnull=False):
        plan = membership.id_plan
        duration_months = getattr(plan, 'duration_days', 12) if plan else 12
        expiry_date = add_months(membership.start_date, duration_months)
        status = expiry_date > now

        changed_fields = []
        if membership.expiry_date != expiry_date:
            membership.expiry_date = expiry_date
            changed_fields.append('expiry_date')
        if membership.status != status:
            membership.status = status
            changed_fields.append('status')

        if changed_fields:
            membership.save(update_fields=changed_fields)


class Migration(migrations.Migration):

    dependencies = [
        ('membership', '0002_alter_membershipplan_duration_days'),
    ]

    operations = [
        migrations.RunPython(recalculate_membership_expiry, migrations.RunPython.noop),
    ]

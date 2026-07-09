from django.db import migrations


def deactivate_unused_equity_accounts(apps, schema_editor):
    FinancialAccount = apps.get_model('finance', 'FinancialAccount')
    FinancialAccount.objects.filter(code__in=['3120', '3298']).update(is_active=False)


def reactivate_unused_equity_accounts(apps, schema_editor):
    FinancialAccount = apps.get_model('finance', 'FinancialAccount')
    FinancialAccount.objects.filter(code__in=['3120', '3298']).update(is_active=True)


class Migration(migrations.Migration):

    dependencies = [
        ('finance', '0002_rename_modal_mmi_account'),
    ]

    operations = [
        migrations.RunPython(deactivate_unused_equity_accounts, reactivate_unused_equity_accounts),
    ]

from django.db import migrations


def rename_modal_mmi(apps, schema_editor):
    FinancialAccount = apps.get_model('finance', 'FinancialAccount')
    FinancialAccount.objects.filter(code='3102').update(name='Modal MMI')


def restore_modal_saham(apps, schema_editor):
    FinancialAccount = apps.get_model('finance', 'FinancialAccount')
    FinancialAccount.objects.filter(code='3102').update(name='Modal Saham')


class Migration(migrations.Migration):

    dependencies = [
        ('finance', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(rename_modal_mmi, restore_modal_saham),
    ]

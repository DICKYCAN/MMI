from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('membership', '0003_recalculate_membership_expiry_to_months'),
    ]

    operations = [
        migrations.AlterField(
            model_name='membershipplan',
            name='duration_days',
            field=models.PositiveSmallIntegerField(default=12, verbose_name='duration_months'),
        ),
    ]

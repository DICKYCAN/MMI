# Generated for certification payment integration.

import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('certification', '0003_alter_certification_cover_image'),
        ('payment', '0001_initial'),
    ]

    operations = [
        migrations.AlterField(
            model_name='payment',
            name='payment_category',
            field=models.CharField(choices=[
                ('membership', 'Membership'),
                ('event', 'Event Registration'),
                ('certification', 'Certification Registration'),
            ], max_length=20),
        ),
        migrations.AddField(
            model_name='payment',
            name='id_certification_registration',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='payments',
                to='certification.registration',
            ),
        ),
    ]

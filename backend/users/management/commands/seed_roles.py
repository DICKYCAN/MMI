from django.core.management.base import BaseCommand
from django.contrib.auth.models import Group

class Command(BaseCommand):
    help = 'Inisialisasi Role-Based Access Control (RBAC) groups'

    def handle(self, *args, **kwargs):
        roles = ['Financial Admin', 'General Admin', 'Chairman']
        
        for role in roles:
            group, created = Group.objects.get_or_create(name=role)
            if created:
                self.stdout.write(self.style.SUCCESS(f'Successfully created role: "{role}"'))
            else:
                self.stdout.write(self.style.WARNING(f'Role already exists: "{role}"'))

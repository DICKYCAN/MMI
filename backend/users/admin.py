from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import CustomUser


@admin.register(CustomUser)
class CustomUserAdmin(UserAdmin):
    ordering = ('email',)
    list_display = ('email', 'username', 'full_name', 'is_staff', 'is_active')
    search_fields = ('email', 'username', 'full_name', 'phone_number', 'institution')

    fieldsets = UserAdmin.fieldsets + (
        (
            'MMI Profile',
            {
                'fields': (
                    'full_name',
                    'phone_number',
                    'institution',
                    'address',
                    'recovery_code_expires_at',
                )
            },
        ),
    )

    add_fieldsets = UserAdmin.add_fieldsets + (
        (
            'MMI Profile',
            {
                'fields': (
                    'full_name',
                    'email',
                    'phone_number',
                    'institution',
                    'address',
                )
            },
        ),
    )

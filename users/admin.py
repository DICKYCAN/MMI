from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import CustomUser, Membership, MembershipPlan


@admin.register(MembershipPlan)
class MembershipPlanAdmin(admin.ModelAdmin):
    list_display = ('plan_name', 'price', 'duration_days')
    search_fields = ('plan_name',)
    list_filter = ('duration_days',)

@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ('id_user', 'id_plan', 'status', 'start_date', 'expiry_date')
    search_fields = ('id_user__email', 'id_user__full_name', 'id_plan__plan_name')
    list_filter = ('status', 'id_plan')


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

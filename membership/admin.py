from django.contrib import admin
from .models import MembershipPlan, Membership

@admin.register(MembershipPlan)
class MembershipPlanAdmin(admin.ModelAdmin):
    list_display = ('plan_name', 'price', 'duration_months_display')
    search_fields = ('plan_name',)
    list_filter = ('duration_days',)

    @admin.display(description='duration_months')
    def duration_months_display(self, obj):
        return obj.duration_months

@admin.register(Membership)
class MembershipAdmin(admin.ModelAdmin):
    list_display = ('id_user', 'id_plan', 'status', 'start_date', 'expiry_date')
    search_fields = ('id_user__email', 'id_user__full_name', 'id_plan__plan_name')
    list_filter = ('status', 'id_plan')


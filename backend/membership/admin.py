from django.contrib import admin, messages

from .models import MembershipPlan, Membership, LegacyMember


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


@admin.register(LegacyMember)
class LegacyMemberAdmin(admin.ModelAdmin):
    list_display    = (
        'full_name', 'email', 'phone_number',
        'legacy_expiry_date', 'source', 'claimed_by', 'claimed_at',
    )
    list_filter     = ('source', 'claimed_by')
    search_fields   = ('full_name', 'email', 'phone_number')
    readonly_fields = ('claimed_by', 'claimed_at', 'created_at')
    ordering        = ('full_name',)
    actions         = ['reset_claim']

    @admin.action(description='Reset klaim (hapus claimed_by & claimed_at)')
    def reset_claim(self, request, queryset):
        """
        Gunakan jika ada klaim yang salah dan perlu di-reset.
        PERHATIAN: Membership yang sudah dibuat TIDAK ikut dihapus otomatis.
        """
        updated = queryset.update(claimed_by=None, claimed_at=None)
        self.message_user(
            request,
            f'{updated} record berhasil di-reset.',
            messages.SUCCESS,
        )

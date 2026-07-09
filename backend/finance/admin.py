from django.contrib import admin

from .models import FinancialAccount, FinancialAttachment, FinancialReportConfig, FinancialTransaction


@admin.register(FinancialAccount)
class FinancialAccountAdmin(admin.ModelAdmin):
    list_display = ('code', 'name', 'account_type', 'is_active')
    list_filter = ('account_type', 'is_active')
    search_fields = ('code', 'name')


class FinancialAttachmentInline(admin.TabularInline):
    model = FinancialAttachment
    extra = 0
    readonly_fields = ('file_path', 'file_url', 'uploaded_by', 'uploaded_at')


@admin.register(FinancialTransaction)
class FinancialTransactionAdmin(admin.ModelAdmin):
    list_display = ('transaction_date', 'source', 'transaction_type', 'account', 'subcategory', 'amount', 'is_auto_generated')
    list_filter = ('source', 'transaction_type', 'is_auto_generated', 'account')
    search_fields = ('description', 'subcategory', 'reference_id')
    readonly_fields = ('created_at', 'updated_at')
    inlines = [FinancialAttachmentInline]


@admin.register(FinancialReportConfig)
class FinancialReportConfigAdmin(admin.ModelAdmin):
    list_display = ('effective_date', 'opening_cash_balance', 'retained_earnings_balance', 'updated_at')

from django.contrib import admin
from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('order_id', 'id_user', 'payment_category', 'gross_amount', 'transaction_status', 'created_at')
    list_filter = ('transaction_status', 'payment_category')
    search_fields = ('order_id', 'midtrans_transaction_id', 'id_user__email')
    readonly_fields = ('id_payment', 'order_id', 'snap_token', 'snap_redirect_url', 'midtrans_transaction_id')
    ordering = ('-created_at',)

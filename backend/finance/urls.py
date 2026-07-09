from django.urls import path

from . import views

urlpatterns = [
    path('accounts/', views.accounts_view, name='finance-accounts'),
    path('sync/', views.sync_view, name='finance-sync'),
    path('dashboard/', views.dashboard_view, name='finance-dashboard'),
    path('transactions/', views.transactions_view, name='finance-transactions'),
    path('transactions/export/', views.transactions_export_view, name='finance-transactions-export'),
    path('transactions/<uuid:transaction_id>/', views.transaction_detail_view, name='finance-transaction-detail'),
    path('transactions/<uuid:transaction_id>/attachments/', views.attachment_view, name='finance-transaction-attachments'),
    path('transactions/<uuid:transaction_id>/attachments/<uuid:attachment_id>/', views.attachment_detail_view, name='finance-transaction-attachment-detail'),
    path('reports/profit-loss/', views.profit_loss_view, name='finance-profit-loss'),
    path('reports/financial-position/', views.financial_position_view, name='finance-financial-position'),
    path('reports/export/', views.export_view, name='finance-export'),
]

from django.urls import path

from . import views

urlpatterns = [
    path('accounts/', views.accounts_view, name='finance-accounts'),
    path('journal/', views.manual_journal_view, name='finance-manual-journal'),
    path('income/', views.manual_income_view, name='finance-manual-income'),
    path('expense/', views.manual_expense_view, name='finance-manual-expense'),
    path('reports/annual/', views.annual_report_view, name='finance-annual-report'),
]

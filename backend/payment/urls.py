from django.urls import path
from . import views

urlpatterns = [
    path('membership/', views.create_membership_payment, name='payment-membership'),
    path('event/', views.create_event_payment, name='payment-event'),
    path('certification/', views.create_certification_payment, name='payment-certification'),
    path('notification/', views.notification_handler, name='payment-notification'),
    path('status/<str:order_id>/', views.payment_status, name='payment-status'),
    path('confirm/<str:order_id>/', views.confirm_payment, name='payment-confirm'),
    path('resume/<str:order_id>/', views.resume_payment, name='payment-resume'),
    path('history/', views.transaction_history, name='payment-history'),
]

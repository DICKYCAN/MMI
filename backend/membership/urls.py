from django.urls import path
from . import views

urlpatterns = [
    path('plans/', views.membership_plans_view, name='membership-plans'),
    path('all/', views.all_memberships_view, name='all-memberships'),
    path('edit/', views.edit_membership_view, name='edit-membership'),
]

from django.urls import path

from . import views

urlpatterns = [
    path('csrf/', views.csrf_view, name='auth-csrf'),
    path('me/', views.me_view, name='auth-me'),
    path('register/', views.register_view, name='auth-register'),
    path('login/', views.login_view, name='auth-login'),
    path('logout/', views.logout_view, name='auth-logout'),
    path('forgot-account/', views.forgot_account_view, name='auth-forgot-account'),
    path('reset-password/', views.reset_password_view, name='auth-reset-password'),
    path('profile/', views.profile_view, name='auth-profile'),
    path('membership-plans/', views.membership_plans_view, name='membership-plans'),
    path('all-memberships/', views.all_memberships_view, name='all-memberships'),
]

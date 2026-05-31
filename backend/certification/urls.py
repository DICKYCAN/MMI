from django.urls import path
from . import views

urlpatterns = [
    path('programs/', views.program_list, name='cert_program_list'),
    path('programs/<uuid:id_program>/', views.program_detail, name='cert_program_detail'),
    path('programs/create/', views.program_create, name='cert_program_create'),

    path('daftar/', views.daftar, name='cert_daftar'),
    path('revisi/<uuid:id_pendaftaran>/', views.revisi_daftar, name='cert_revisi'),
    path('payment/initiate/<uuid:id_pendaftaran>/', views.payment_initiate, name='cert_payment_initiate'),
    path('my/', views.my_pendaftaran, name='cert_my'),

    path('admin/pendaftaran/', views.admin_pendaftaran_list, name='cert_admin_list'),
    path('admin/pendaftaran/<uuid:id_pendaftaran>/', views.admin_pendaftaran_detail, name='cert_admin_detail'),
    path('admin/sertifikat/', views.admin_sertifikat, name='cert_admin_sertifikat'),
    path('admin/sertifikat/<uuid:id_pendaftaran>/', views.admin_sertifikat_create, name='cert_admin_sertifikat_create'),

    path('verify/<str:nomor>/', views.verifikasi_sertifikat, name='cert_verify'),
]

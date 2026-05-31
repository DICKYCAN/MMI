from django.urls import path
from .views import event_list, event_detail, event_register, get_participants, update_attendance, my_events

urlpatterns = [
    path('', event_list, name='allevents'),
    path('<int:id>/', event_detail, name='eventdetail'),
    path('register/<int:id>/', event_register, name='event_register'),
    path('participants/', get_participants, name='allparticipants'),
    path('participants/<int:id>/', update_attendance, name='updateattendance'),
    path('myevents/', my_events, name='my_events'), 
]   
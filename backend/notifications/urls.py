
from django.urls import path

from .views import (
    NotificationListView,
    MarkNotificationReadView,
    UnreadNotificationCountView,
    NotificationPreferenceView,
    
)

urlpatterns = [
    path('', NotificationListView.as_view(), name='notification-list'),

    path(
        '<int:pk>/read/',
        MarkNotificationReadView.as_view(),
        name='mark-notification-read'
    ),

    path(
        'unread-count/',
        UnreadNotificationCountView.as_view(),
        name='unread-notification-count'
    ),

    path(
        'preferences/',
        NotificationPreferenceView.as_view(),
        name='notification-preferences'
    ),

]

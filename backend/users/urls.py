
from django.urls import path

from .views import (
    UserRegistrationView,
    UserProfileView,
    FollowUserView,
    FollowRequestsListView,
    AcceptFollowRequestView,
    RejectFollowRequestView,
    FollowersListView,
    FollowingListView,
    UserSearchView,
    ChangePasswordView,
    ForgotPasswordView,
    GenerateResetTokenView,
    ResetPasswordView,
    BlockUserView,
    BlockedUsersListView,
    PrivacySettingsView,
)

urlpatterns = [
    path('register/', UserRegistrationView.as_view(), name='register'),
    path('me/', UserProfileView.as_view(), name='my-profile'),

    path('follow/<int:user_id>/', FollowUserView.as_view(), name='follow-user'),

    path(
        'follow-requests/',
        FollowRequestsListView.as_view(),
        name='follow-requests'
    ),
    path(
        'follow-requests/<int:request_id>/accept/',
        AcceptFollowRequestView.as_view(),
        name='accept-follow-request'
    ),
    path(
        'follow-requests/<int:request_id>/reject/',
        RejectFollowRequestView.as_view(),
        name='reject-follow-request'
    ),

    path('followers/<int:user_id>/', FollowersListView.as_view(), name='followers'),
    path('following/<int:user_id>/', FollowingListView.as_view(), name='following'),

    path('block/<int:user_id>/', BlockUserView.as_view(), name='block-user'),
    path('blocked/', BlockedUsersListView.as_view(), name='blocked-users'),

    path('search/', UserSearchView.as_view(), name='user-search'),

    path('change-password/', ChangePasswordView.as_view(), name='change-password'),
    path('forgot-password/', ForgotPasswordView.as_view(), name='forgot-password'),
    path('generate-reset-token/', GenerateResetTokenView.as_view(), name='generate-reset-token'),
    path('reset-password/', ResetPasswordView.as_view(), name='reset-password'),
    path(
      'privacy/',
       PrivacySettingsView.as_view(),
       
       name='privacy-settings'
    ),
]



from rest_framework import serializers
from .models import Notification, NotificationPreference


class NotificationSerializer(serializers.ModelSerializer):

    sender_username = serializers.ReadOnlyField(
        source='sender.username'
    )

    recipient_username = serializers.ReadOnlyField(
        source='recipient.username'
    )

    class Meta:
        model = Notification
        fields = [
            'id',
            'sender',
            'sender_username',
            'recipient',
            'recipient_username',
            'notification_type',
            'post',
            'message',
            'is_read',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'sender',
            'recipient',
            'created_at'
        ]


class NotificationPreferenceSerializer(serializers.ModelSerializer):

    class Meta:
        model = NotificationPreference
        fields = [
            'likes_enabled',
            'comments_enabled',
            'follows_enabled',
            'updated_at'
        ]

        read_only_fields = ['updated_at']

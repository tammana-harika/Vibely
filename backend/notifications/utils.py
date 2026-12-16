
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .models import Notification, NotificationPreference
from .serializers import NotificationSerializer


def send_notification_to_user(notification):
    channel_layer = get_channel_layer()

    if channel_layer is None:
        return

    notification_data = NotificationSerializer(notification).data

    async_to_sync(channel_layer.group_send)(
        f"user_{notification.recipient_id}",
        {
            "type": "notification_created",
            "notification": notification_data,
        }
    )


def create_notification_if_enabled(
    recipient,
    sender,
    notification_type,
    message,
    post=None
):
    """
    Create and send a notification only if the recipient
    has enabled that notification type.
    """

    preference_fields = {
        "like": "likes_enabled",
        "comment": "comments_enabled",
        "follow": "follows_enabled",
    }

    preference_field = preference_fields.get(notification_type)

    if preference_field is None:
        return None

    preferences = NotificationPreference.objects.filter(
        user=recipient
    ).first()

    # If preferences haven't been created yet, all notifications
    # remain enabled by default.
    if preferences and not getattr(preferences, preference_field):
        return None

    notification = Notification.objects.create(
        recipient=recipient,
        sender=sender,
        notification_type=notification_type,
        message=message,
        post=post
    )

    send_notification_to_user(notification)

    return notification



from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone


def story_upload_path(instance, filename):
    return f"stories/{instance.user_id}/{filename}"


def story_expiry_time():
    return timezone.now() + timedelta(hours=24)


class Story(models.Model):
    MEDIA_TYPES = [
        ("image", "Image"),
        ("video", "Video"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="stories",
    )

    media = models.FileField(upload_to=story_upload_path)

    media_type = models.CharField(
        max_length=10,
        choices=MEDIA_TYPES,
    )

    caption = models.CharField(max_length=250, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    expires_at = models.DateTimeField(default=story_expiry_time)

    def __str__(self):
        return f"{self.user.username}'s story"


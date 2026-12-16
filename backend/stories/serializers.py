
from rest_framework import serializers
from django.utils import timezone

from .models import Story


class StorySerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    class Meta:
        model = Story
        fields = [
            "id",
            "user",
            "username",
            "media",
            "media_type",
            "caption",
            "created_at",
            "expires_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "username",
            "created_at",
            "expires_at",
        ]

    def validate_media(self, value):
        max_size = 50 * 1024 * 1024  # 50 MB

        if value.size > max_size:
            raise serializers.ValidationError(
                "Story file must be 50 MB or smaller."
            )

        return value

    def validate(self, data):
        media = data.get("media")
        media_type = data.get("media_type")

        if media:
            content_type = getattr(media, "content_type", "")

            if media_type == "image" and not content_type.startswith("image/"):
                raise serializers.ValidationError(
                    {"media": "Please upload a valid image."}
                )

            if media_type == "video" and not content_type.startswith("video/"):
                raise serializers.ValidationError(
                    {"media": "Please upload a valid video."}
                )

        return data


from django.utils import timezone
from django.db.models import Q

from rest_framework import generics, permissions
from rest_framework.parsers import MultiPartParser, FormParser

from .models import Story
from .serializers import StorySerializer
from users.models import Block


class IsStoryOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True

        return obj.user == request.user


def visible_stories_for_user(user):
    """
    Return active stories, excluding stories belonging to users
    involved in a block relationship with the current user.
    """

    queryset = Story.objects.filter(
        expires_at__gt=timezone.now()
    ).select_related("user")

    if user.is_authenticated:
        blocked_relationships = Block.objects.filter(
            Q(blocker=user) | Q(blocked=user)
        )

        blocked_user_ids = set()

        for block in blocked_relationships:
            blocked_user_ids.add(block.blocker_id)
            blocked_user_ids.add(block.blocked_id)

        blocked_user_ids.discard(user.id)

        queryset = queryset.exclude(
            user_id__in=blocked_user_ids
        )

    return queryset.order_by("-created_at")


class StoryListCreateView(generics.ListCreateAPIView):
    serializer_class = StorySerializer
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        return visible_stories_for_user(self.request.user)

    def get_permissions(self):
        if self.request.method == "POST":
            return [permissions.IsAuthenticated()]

        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class StoryDetailView(generics.RetrieveDestroyAPIView):
    serializer_class = StorySerializer
    permission_classes = [
        permissions.IsAuthenticatedOrReadOnly,
        IsStoryOwnerOrReadOnly,
    ]

    def get_queryset(self):
        return visible_stories_for_user(self.request.user)



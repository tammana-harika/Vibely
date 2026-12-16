
from django.db.models import Q
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import (
    IsAuthenticated,
    IsAuthenticatedOrReadOnly
)
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from .models import Post, Like, Comment
from .serializers import PostSerializer, LikeSerializer, CommentSerializer
from .permissions import IsAuthorOrReadOnly

from notifications.utils import create_notification_if_enabled

from users.models import Block


def get_blocked_user_ids(user):
    if not user.is_authenticated:
        return []

    return Block.objects.filter(
        Q(blocker=user) | Q(blocked=user)
    ).values_list(
        'blocker_id', 'blocked_id'
    )


def visible_posts_for_user(user):
    queryset = Post.objects.all()

    if user.is_authenticated:
        blocked_relations = Block.objects.filter(
            Q(blocker=user) | Q(blocked=user)
        )

        blocked_ids = set()

        for blocker_id, blocked_id in blocked_relations.values_list(
            'blocker_id', 'blocked_id'
        ):
            blocked_ids.add(blocker_id)
            blocked_ids.add(blocked_id)

        blocked_ids.discard(user.id)

        queryset = queryset.exclude(author_id__in=blocked_ids)

    return queryset


def users_are_blocked(user1, user2):
    return Block.objects.filter(
        Q(blocker=user1, blocked=user2) |
        Q(blocker=user2, blocked=user1)
    ).exists()


class PostListCreateView(generics.ListCreateAPIView):
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return visible_posts_for_user(
            self.request.user
        ).order_by('-created_at')

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)


class PostDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PostSerializer
    permission_classes = [
        IsAuthenticatedOrReadOnly,
        IsAuthorOrReadOnly
    ]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return visible_posts_for_user(
            self.request.user
        )


class LikePostView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        post = get_object_or_404(Post, pk=pk)

        if users_are_blocked(request.user, post.author):
            return Response(
                {"message": "You cannot interact with this user's post."},
                status=status.HTTP_403_FORBIDDEN
            )

        like, created = Like.objects.get_or_create(
            user=request.user,
            post=post
        )

        if not created:
            return Response(
                {"message": "You already liked this post."},
                status=status.HTTP_200_OK
            )

        if post.author != request.user:
            create_notification_if_enabled(
                recipient=post.author,
                sender=request.user,
                notification_type='like',
                post=post,
                message=f"{request.user.username} liked your post."
            )

        serializer = LikeSerializer(like)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

    def delete(self, request, pk):
        post = get_object_or_404(Post, pk=pk)

        if users_are_blocked(request.user, post.author):
            return Response(
                {"message": "You cannot interact with this user's post."},
                status=status.HTTP_403_FORBIDDEN
            )

        like = Like.objects.filter(
            user=request.user,
            post=post
        ).first()

        if like is None:
            return Response(
                {"message": "You have not liked this post."},
                status=status.HTTP_404_NOT_FOUND
            )

        like.delete()

        return Response(
            {"message": "Like removed successfully."},
            status=status.HTTP_200_OK
        )


class CommentListCreateView(generics.ListCreateAPIView):
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_post(self):
        return get_object_or_404(
            visible_posts_for_user(self.request.user),
            pk=self.kwargs['pk']
        )

    def get_queryset(self):
        post = self.get_post()

        return Comment.objects.filter(
            post=post
        ).order_by('-created_at')

    def perform_create(self, serializer):
        post = self.get_post()

        comment = serializer.save(
            user=self.request.user,
            post=post
        )

        if post.author != self.request.user:
            create_notification_if_enabled(
                recipient=post.author,
                sender=self.request.user,
                notification_type='comment',
                post=post,
                message=f"{self.request.user.username} commented on your post."
            )


class CommentDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CommentSerializer
    permission_classes = [
        IsAuthenticated,
        IsAuthorOrReadOnly
    ]

    def get_queryset(self):
        return Comment.objects.filter(
            post__in=visible_posts_for_user(self.request.user)
        )


class FeedView(generics.ListAPIView):
    serializer_class = PostSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        following_users = user.following.values_list(
            'following_id',
            flat=True
        )

        return visible_posts_for_user(user).filter(
            author__in=list(following_users) + [user.id]
        ).order_by('-created_at')


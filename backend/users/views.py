
from django.db.models import Q
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

from notifications.utils import create_notification_if_enabled

from .models import Follow, FollowRequest, Block
from .serializers import (
    UserRegistrationSerializer,
    UserProfileSerializer,
    FollowSerializer,
    FollowRequestSerializer,
    BlockSerializer,
    ChangePasswordSerializer,
    ForgotPasswordSerializer,
    ResetPasswordSerializer
)

User = get_user_model()


def users_are_blocked(user1, user2):
    return Block.objects.filter(
        Q(blocker=user1, blocked=user2) |
        Q(blocker=user2, blocked=user1)
    ).exists()


class UserRegistrationView(generics.CreateAPIView):
    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny]


class UserProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self):
        return self.request.user


class PrivacySettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({
            "is_private": request.user.is_private
        })

    def patch(self, request):
        is_private = request.data.get("is_private")

        if not isinstance(is_private, bool):
            return Response(
                {"message": "is_private must be true or false."},
                status=status.HTTP_400_BAD_REQUEST
            )

        request.user.is_private = is_private
        request.user.save(update_fields=["is_private"])

        return Response({
            "message": (
                "Your account is now private."
                if is_private
                else "Your account is now public."
            ),
            "is_private": request.user.is_private
        }, status=status.HTTP_200_OK)



class FollowUserView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, user_id):
        following_user = get_object_or_404(User, id=user_id)

        if request.user == following_user:
            return Response(
                {"message": "You cannot follow yourself."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if users_are_blocked(request.user, following_user):
            return Response(
                {"message": "You cannot follow this user."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Already following?
        if Follow.objects.filter(
            follower=request.user,
            following=following_user
        ).exists():
            return Response(
                {"message": "You already follow this user."},
                status=status.HTTP_200_OK
            )

        # Private account: create a follow request.
        if following_user.is_private:
            follow_request, created = FollowRequest.objects.get_or_create(
                requester=request.user,
                recipient=following_user
            )

            if not created:
                return Response(
                    {"message": "Your follow request is already pending."},
                    status=status.HTTP_200_OK
                )

            create_notification_if_enabled(
                recipient=following_user,
                sender=request.user,
                notification_type='follow',
                message=(
                    f"{request.user.username} requested to follow you."
                )
            )

            serializer = FollowRequestSerializer(follow_request)

            return Response(
                {
                    "message": "Follow request sent successfully.",
                    "request": serializer.data
                },
                status=status.HTTP_201_CREATED
            )

        # Public account: follow immediately.
        follow, created = Follow.objects.get_or_create(
            follower=request.user,
            following=following_user
        )

        if created:
            create_notification_if_enabled(
                recipient=following_user,
                sender=request.user,
                notification_type='follow',
                message=f"{request.user.username} started following you."
            )

        serializer = FollowSerializer(follow)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED
        )

    def delete(self, request, user_id):
        following_user = get_object_or_404(User, id=user_id)

        # Cancel a pending follow request first.
        follow_request = FollowRequest.objects.filter(
            requester=request.user,
            recipient=following_user
        ).first()

        if follow_request:
            follow_request.delete()

            return Response(
                {"message": "Follow request cancelled successfully."},
                status=status.HTTP_200_OK
            )

        # Otherwise, unfollow.
        follow = Follow.objects.filter(
            follower=request.user,
            following=following_user
        ).first()

        if follow is None:
            return Response(
                {"message": "You are not following this user."},
                status=status.HTTP_404_NOT_FOUND
            )

        follow.delete()

        return Response(
            {"message": "Unfollowed successfully."},
            status=status.HTTP_200_OK
        )


class FollowRequestsListView(generics.ListAPIView):
    serializer_class = FollowRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return FollowRequest.objects.filter(
            recipient=self.request.user
        ).select_related(
            'requester',
            'recipient'
        )


class AcceptFollowRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, request_id):
        follow_request = get_object_or_404(
            FollowRequest,
            id=request_id,
            recipient=request.user
        )

        requester = follow_request.requester

        if users_are_blocked(request.user, requester):
            follow_request.delete()

            return Response(
                {"message": "This request cannot be accepted."},
                status=status.HTTP_403_FORBIDDEN
            )

        Follow.objects.get_or_create(
            follower=requester,
            following=request.user
        )

        follow_request.delete()

        # Notify the person whose request was accepted.
        create_notification_if_enabled(
            recipient=requester,
            sender=request.user,
            notification_type='follow',
            message=(
                f"{request.user.username} accepted your follow request."
            )
        )

        return Response(
            {"message": f"You accepted {requester.username}'s follow request."},
            status=status.HTTP_200_OK
        )


class RejectFollowRequestView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, request_id):
        follow_request = get_object_or_404(
            FollowRequest,
            id=request_id,
            recipient=request.user
        )

        requester_username = follow_request.requester.username
        follow_request.delete()

        return Response(
            {"message": f"You rejected {requester_username}'s follow request."},
            status=status.HTTP_200_OK
        )


class FollowersListView(generics.ListAPIView):
    serializer_class = FollowSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = get_object_or_404(User, id=self.kwargs['user_id'])

        if users_are_blocked(self.request.user, user):
            return Follow.objects.none()

        blocked_ids = Block.objects.filter(
            Q(blocker=self.request.user) |
            Q(blocked=self.request.user)
        ).values_list('blocker_id', 'blocked_id')

        blocked_user_ids = set()

        for blocker_id, blocked_id in blocked_ids:
            blocked_user_ids.add(blocker_id)
            blocked_user_ids.add(blocked_id)

        return Follow.objects.filter(
            following=user
        ).exclude(
            follower_id__in=blocked_user_ids
        )


class FollowingListView(generics.ListAPIView):
    serializer_class = FollowSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = get_object_or_404(User, id=self.kwargs['user_id'])

        if users_are_blocked(self.request.user, user):
            return Follow.objects.none()

        blocked_ids = Block.objects.filter(
            Q(blocker=self.request.user) |
            Q(blocked=self.request.user)
        ).values_list('blocker_id', 'blocked_id')

        blocked_user_ids = set()

        for blocker_id, blocked_id in blocked_ids:
            blocked_user_ids.add(blocker_id)
            blocked_user_ids.add(blocked_id)

        return Follow.objects.filter(
            follower=user
        ).exclude(
            following_id__in=blocked_user_ids
        )


class UserSearchView(generics.ListAPIView):
    serializer_class = UserProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        query = self.request.query_params.get('username', '')

        if not query:
            return User.objects.none()

        blocked_relations = Block.objects.filter(
            Q(blocker=self.request.user) |
            Q(blocked=self.request.user)
        )

        blocked_ids = set()

        for blocker_id, blocked_id in blocked_relations.values_list(
            'blocker_id', 'blocked_id'
        ):
            blocked_ids.add(blocker_id)
            blocked_ids.add(blocked_id)

        return User.objects.filter(
            username__icontains=query
        ).exclude(
            id__in=blocked_ids
        ).exclude(
            id=self.request.user.id
        )


class ChangePasswordView(generics.GenericAPIView):
    serializer_class = ChangePasswordSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = self.get_serializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        request.user.set_password(
            serializer.validated_data['new_password']
        )
        request.user.save()

        return Response({
            "message": "Password changed successfully."
        }, status=status.HTTP_200_OK)


class ForgotPasswordView(generics.GenericAPIView):
    serializer_class = ForgotPasswordSerializer
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        return Response({
            "message": "Email verified. Password reset can proceed."
        }, status=status.HTTP_200_OK)


class GenerateResetTokenView(generics.GenericAPIView):
    serializer_class = ForgotPasswordSerializer
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email']
        user = User.objects.get(email=email)

        token = default_token_generator.make_token(user)
        uid = urlsafe_base64_encode(force_bytes(user.pk))

        return Response({
            "uid": uid,
            "token": token,
            "message": "Password reset token generated."
        }, status=status.HTTP_200_OK)


class ResetPasswordView(generics.GenericAPIView):
    serializer_class = ResetPasswordSerializer
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        uid = request.data.get('uid')
        token = serializer.validated_data['token']

        try:
            user_id = urlsafe_base64_decode(uid).decode()
            user = User.objects.get(pk=user_id)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"error": "Invalid reset link."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"error": "Invalid or expired reset token."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user.set_password(serializer.validated_data['new_password'])
        user.save()

        return Response({
            "message": "Password reset successfully."
        }, status=status.HTTP_200_OK)


class BlockUserView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, user_id):
        blocked_user = get_object_or_404(User, id=user_id)

        if request.user == blocked_user:
            return Response(
                {"message": "You cannot block yourself."},
                status=status.HTTP_400_BAD_REQUEST
            )

        block, created = Block.objects.get_or_create(
            blocker=request.user,
            blocked=blocked_user
        )

        if not created:
            return Response(
                {"message": "You have already blocked this user."},
                status=status.HTTP_200_OK
            )

        Follow.objects.filter(
            Q(follower=request.user, following=blocked_user) |
            Q(follower=blocked_user, following=request.user)
        ).delete()

        # Remove pending requests in both directions.
        FollowRequest.objects.filter(
            Q(requester=request.user, recipient=blocked_user) |
            Q(requester=blocked_user, recipient=request.user)
        ).delete()

        return Response(
            {"message": f"You blocked {blocked_user.username}."},
            status=status.HTTP_201_CREATED
        )

    def delete(self, request, user_id):
        blocked_user = get_object_or_404(User, id=user_id)

        block = Block.objects.filter(
            blocker=request.user,
            blocked=blocked_user
        ).first()

        if block is None:
            return Response(
                {"message": "This user is not in your blocked list."},
                status=status.HTTP_404_NOT_FOUND
            )

        block.delete()

        return Response(
            {"message": f"You unblocked {blocked_user.username}."},
            status=status.HTTP_200_OK
        )


class BlockedUsersListView(generics.ListAPIView):
    serializer_class = BlockSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Block.objects.filter(
            blocker=self.request.user
        ).select_related('blocked').order_by('-created_at')




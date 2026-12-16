
from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password as django_validate_password

from .models import User, Follow, FollowRequest, Block


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ['username', 'email', 'password']

    def validate_password(self, value):
        django_validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class UserProfileSerializer(serializers.ModelSerializer):
    followers_count = serializers.SerializerMethodField()
    following_count = serializers.SerializerMethodField()
    posts_count = serializers.SerializerMethodField()
    is_following = serializers.SerializerMethodField()
    is_private = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'bio',
            'profile_picture',
            'followers_count',
            'following_count',
            'posts_count',
            'is_following',
            'is_private',
        ]
        read_only_fields = ['id', 'username', 'email']

    def get_followers_count(self, obj):
        return obj.followers.count()

    def get_following_count(self, obj):
        return obj.following.count()

    def get_posts_count(self, obj):
        return obj.posts.count()

    def get_is_following(self, obj):
        request = self.context.get('request')

        if not request or not request.user.is_authenticated:
            return False

        return Follow.objects.filter(
            follower=request.user,
            following=obj
        ).exists()


class FollowSerializer(serializers.ModelSerializer):
    follower_username = serializers.ReadOnlyField(source='follower.username')
    following_username = serializers.ReadOnlyField(source='following.username')

    class Meta:
        model = Follow
        fields = [
            'id',
            'follower',
            'follower_username',
            'following',
            'following_username',
            'created_at'
        ]
        read_only_fields = ['id', 'follower', 'created_at']


class FollowRequestSerializer(serializers.ModelSerializer):
    requester_username = serializers.ReadOnlyField(
        source='requester.username'
    )

    requester_profile_picture = serializers.ImageField(
        source='requester.profile_picture',
        read_only=True
    )

    class Meta:
        model = FollowRequest
        fields = [
            'id',
            'requester',
            'requester_username',
            'requester_profile_picture',
            'recipient',
            'created_at'
        ]
        read_only_fields = fields


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True)

    def validate_old_password(self, value):
        user = self.context['request'].user

        if not user.check_password(value):
            raise serializers.ValidationError(
                "Your current password is incorrect."
            )

        return value

    def validate_new_password(self, value):
        from django.contrib.auth.password_validation import validate_password

        validate_password(value)
        return value


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        if not User.objects.filter(email=value).exists():
            raise serializers.ValidationError(
                "No account found with this email address."
            )

        return value


class ResetPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()
    token = serializers.CharField()
    new_password = serializers.CharField()

    def validate_new_password(self, value):
        from django.contrib.auth.password_validation import validate_password

        validate_password(value)
        return value


class BlockSerializer(serializers.ModelSerializer):
    blocked_username = serializers.ReadOnlyField(
        source='blocked.username'
    )

    blocked_profile_picture = serializers.ImageField(
        source='blocked.profile_picture',
        read_only=True
    )

    class Meta:
        model = Block
        fields = [
            'id',
            'blocked',
            'blocked_username',
            'blocked_profile_picture',
            'created_at'
        ]
        read_only_fields = fields

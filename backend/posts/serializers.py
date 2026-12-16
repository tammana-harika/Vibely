
from rest_framework import serializers
from .models import Post, Like, Comment


class PostSerializer(serializers.ModelSerializer):

    author_username = serializers.ReadOnlyField(
        source='author.username'
    )

    image = serializers.ImageField(
        required=False,
        allow_null=True
    )

    like_count = serializers.SerializerMethodField()
    liked_by_user = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            'id',
            'author',
            'author_username',
            'content',
            'image',
            'like_count',
            'liked_by_user',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'author',
            'created_at',
            'updated_at'
        ]

    def get_like_count(self, obj):
        return obj.likes.count()

    def get_liked_by_user(self, obj):
        request = self.context.get('request')

        if request and request.user.is_authenticated:
            return obj.likes.filter(user=request.user).exists()

        return False


class LikeSerializer(serializers.ModelSerializer):

    username = serializers.ReadOnlyField(
        source='user.username'
    )

    class Meta:
        model = Like
        fields = [
            'id',
            'user',
            'username',
            'post',
            'created_at'
        ]

        read_only_fields = [
            'id',
            'user',
            'created_at'
        ]


class CommentSerializer(serializers.ModelSerializer):

    username = serializers.ReadOnlyField(
        source='user.username'
    )

    class Meta:
        model = Comment
        fields = [
            'id',
            'user',
            'username',
            'post',
            'content',
            'created_at',
            'updated_at'
        ]

        read_only_fields = [
            'id',
            'user',
            'post',
            'created_at',
            'updated_at'
        ]

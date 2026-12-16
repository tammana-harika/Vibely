
from rest_framework.permissions import BasePermission, SAFE_METHODS
from django.db.models import Q
from users.models import Block


class IsAuthorOrReadOnly(BasePermission):

    def has_object_permission(self, request, view, obj):

        # Identify the owner of the object.
        if hasattr(obj, 'author'):
            owner = obj.author
        elif hasattr(obj, 'user'):
            owner = obj.user
        else:
            return False

        # Prevent either blocked person from accessing the other's content.
        if request.user.is_authenticated:
            is_blocked = Block.objects.filter(
                Q(blocker=request.user, blocked=owner) |
                Q(blocker=owner, blocked=request.user)
            ).exists()

            if is_blocked:
                return False

        # Preserve existing read permissions.
        if request.method in SAFE_METHODS:
            return True

        # Only the owner can modify or delete.
        return owner == request.user


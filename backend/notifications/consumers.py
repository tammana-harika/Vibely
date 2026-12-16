
from channels.generic.websocket import AsyncJsonWebsocketConsumer


class NotificationConsumer(AsyncJsonWebsocketConsumer):

    async def connect(self):
        user = self.scope.get("user")

        # Reject users who are not authenticated
        if not user or not user.is_authenticated:
            await self.close(code=4401)
            return

        self.group_name = f"user_{user.id}"

        # Add this connection to the user's private group
        await self.channel_layer.group_add(
            self.group_name,
            self.channel_name
        )

        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, "group_name"):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )

    async def notification_created(self, event):
        # Send the notification to the connected frontend
        await self.send_json({
            "type": "notification",
            "notification": event["notification"]
        })

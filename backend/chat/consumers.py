import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer
from channels.db import database_sync_to_async
from django.contrib.auth.models import User
from .models import ChatMessage

class ChatConsumer(AsyncJsonWebsocketConsumer):
    room_group_name = "wildtrack_chat"  # global chat room for all users

    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4401)
            return

        await self.channel_layer.group_add("wildtrack_chat", self.channel_name)
        await self.accept()
        
        # Notify others user joined (optional)
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "user_joined",
                "user_id": user.id,
                "username": user.first_name or user.email,
            }
        )

    async def disconnect(self, close_code):
        if hasattr(self, 'room_group_name'):
            await self.channel_layer.group_discard(self.room_group_name, self.channel_name)
            
            # Notify others user left (optional)
            if hasattr(self, 'user'):
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        "type": "user_left",
                        "user_id": self.user.id,
                        "username": self.user.first_name or self.user.email,
                    }
                )

    async def receive_json(self, content):
        message_text = content.get('message', '').strip()
        if not message_text:
            await self.send_json({"error": "Message cannot be empty"})
            return

        # Save to database
        chat_msg = await self.save_message(self.user, message_text)

        # Broadcast to all connected users
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "chat_message",
                "id": chat_msg.id,
                "user_id": self.user.id,
                "username": self.user.first_name or self.user.email,
                "email": self.user.email,
                "message": message_text,
                "created_at": chat_msg.created_at.isoformat(),
            }
        )

    async def chat_message(self, event):
        # Send message to WebSocket
        await self.send_json({
            "type": "message",
            "id": event["id"],
            "user_id": event["user_id"],
            "username": event["username"],
            "email": event["email"],
            "message": event["message"],
            "created_at": event["created_at"],
        })

    async def user_joined(self, event):
        await self.send_json({
            "type": "user_joined",
            "user_id": event["user_id"],
            "username": event["username"],
        })

    async def user_left(self, event):
        await self.send_json({
            "type": "user_left",
            "user_id": event["user_id"],
            "username": event["username"],
        })

    @database_sync_to_async
    def save_message(self, user, message):
        return ChatMessage.objects.create(user=user, message=message)

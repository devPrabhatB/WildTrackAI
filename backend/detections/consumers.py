import json
from channels.generic.websocket import AsyncJsonWebsocketConsumer

class LiveDetectionsConsumer(AsyncJsonWebsocketConsumer):
    async def connect(self):
        user = self.scope.get('user')
        if not user or not user.is_authenticated:
            await self.close(code=4401)  # Unauthorized
            return

        self.group_name = f"user_{user.id}_detections"
        await self.channel_layer.group_add(self.group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(self.group_name, self.channel_name)

    async def detection_event(self, event):
        # event {'type': 'detection_event', 'payload': {...}}
        await self.send_json(event['payload'])

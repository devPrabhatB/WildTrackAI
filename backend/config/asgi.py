# backend/config/asgi.py
import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from django.urls import path

# 1) Point Django to settings BEFORE any Django imports
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")

# 2) Initialize Django first
django_asgi_app = get_asgi_application()

# 3) Import modules that touch Django after initialization
#    Import ONE JWT middleware (reuse your detections one)
from detections.jwt_middleware import JWTAuthMiddleware
from detections.consumers import LiveDetectionsConsumer
from chat.consumers import ChatConsumer

# 4) Define websocket URL patterns
websocket_urlpatterns = [
    path("ws/chat/", ChatConsumer.as_asgi()),
    path("ws/detections/live", LiveDetectionsConsumer.as_asgi()),
]

# 5) Assemble the ASGI application
application = ProtocolTypeRouter({
    "http": django_asgi_app,
    "websocket": JWTAuthMiddleware(
        URLRouter(websocket_urlpatterns)
    ),
})

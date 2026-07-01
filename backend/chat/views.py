from rest_framework.views import APIView
from rest_framework.generics import ListAPIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework.pagination import PageNumberPagination
from drf_spectacular.utils import extend_schema, OpenApiResponse
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

from .models import ChatMessage
from .serializers import ChatMessageSerializer, ChatMessageCreateSerializer

class ChatMessagePagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = 'page_size'
    max_page_size = 100

@extend_schema(tags=["Chat"])
class ChatHistoryView(ListAPIView):
    """GET chat message history with pagination"""
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ChatMessageSerializer
    pagination_class = ChatMessagePagination
    queryset = ChatMessage.objects.all().select_related('user')

@extend_schema(
    tags=["Chat"],
    request=ChatMessageCreateSerializer,
    responses={201: ChatMessageSerializer, 400: OpenApiResponse(description="Validation error")}
)
class ChatSendMessageView(APIView):
    """POST fallback for sending messages (if WebSocket unavailable)"""
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChatMessageCreateSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        message_text = serializer.validated_data['message']
        chat_msg = ChatMessage.objects.create(user=request.user, message=message_text)

        # Broadcast via Channels to all WebSocket clients
        layer = get_channel_layer()
        async_to_sync(layer.group_send)(
            "wildtrack_chat",
            {
                "type": "chat_message",
                "id": chat_msg.id,
                "user_id": request.user.id,
                "username": request.user.first_name or request.user.email,
                "email": request.user.email,
                "message": message_text,
                "created_at": chat_msg.created_at.isoformat(),
            }
        )

        return Response(ChatMessageSerializer(chat_msg).data, status=status.HTTP_201_CREATED)

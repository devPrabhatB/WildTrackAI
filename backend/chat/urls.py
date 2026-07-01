from django.urls import path
from .views import ChatHistoryView, ChatSendMessageView

urlpatterns = [
    path('chat/messages', ChatHistoryView.as_view(), name='chat-history'),
    path('chat/send', ChatSendMessageView.as_view(), name='chat-send'),
]

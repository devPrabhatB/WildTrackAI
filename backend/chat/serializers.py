from rest_framework import serializers
from .models import ChatMessage

class ChatMessageSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.first_name', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = ChatMessage
        fields = ['id', 'username', 'email', 'message', 'created_at']
        read_only_fields = ['id', 'username', 'email', 'created_at']

class ChatMessageCreateSerializer(serializers.Serializer):
    message = serializers.CharField(max_length=5000, trim_whitespace=True)

    def validate_message(self, value):
        if not value.strip():
            raise serializers.ValidationError("Message cannot be empty.")
        return value.strip()

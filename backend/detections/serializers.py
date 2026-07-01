from rest_framework import serializers
from .models import AnimalDetection
from datetime import datetime

def generate_animal_id(prefix: str = "det") -> str:
    # e.g., det-20250819-020355-123456 (UTC time-based)
    return f"{prefix}-{datetime.utcnow().strftime('%Y%m%d-%H%M%S-%f')}"

class AnimalDetectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AnimalDetection
        fields = ['id', 'animal_id', 'animal_name', 'confidence_score', 'created_at']
        read_only_fields = ['id', 'created_at']

    def validate_confidence_score(self, value):
        if value < 0.0 or value > 1.0:
            raise serializers.ValidationError('confidence_score must be between 0.0 and 1.0.')
        return value

    def create(self, validated_data):
        # If animal_id is omitted or empty, generate one automatically.
        if not validated_data.get('animal_id'):
            # Use animal_name prefix if available for readability
            prefix = (validated_data.get('animal_name') or "det").strip().lower().replace(" ", "-")
            validated_data['animal_id'] = generate_animal_id(prefix)
        return super().create(validated_data)

# backend/detections/views_detect.py
from datetime import datetime
from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

# If you already have a Detection model/serializer, import and use them
# from .models import Detection
# from .serializers import DetectionSerializer


class AnimalDetectView(APIView):
    """
    Called by detect_live.py when an animal is detected.
    Requires JWT auth, so we know which user to notify.
    Body: { animal_id, animal_name, confidence_score }
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        user = request.user
        data = request.data

        animal_id = data.get("animal_id")
        animal_name = data.get("animal_name") or "Animal"
        try:
            confidence_score = float(data.get("confidence_score") or 0.0)
        except (TypeError, ValueError):
            confidence_score = 0.0

        # 1) Persist detection (simplified; plug into your model logic)
        # detection = Detection.objects.create(
        #     user=user,
        #     animal_id=animal_id,
        #     animal_name=animal_name,
        #     confidence_score=confidence_score,
        # )
        # serialized = DetectionSerializer(detection).data

        # 2) Broadcast via Channels to this user's detections group
        layer = get_channel_layer()
        group_name = f"user_{user.id}_detections"

        payload = {
            "type": "animal_detected",                    # frontend listens for this
            "animal": animal_name,
            "confidence": confidence_score,               # 0.0–1.0
            "animal_id": animal_id,
            "timestamp": datetime.utcnow().isoformat() + "Z",
        }

        async_to_sync(layer.group_send)(
            group_name,
            {
                "type": "detection_event",                # calls detection_event() in LiveDetectionsConsumer
                "payload": payload,
            },
        )

        return Response(
            {
                "message": "Detection saved and broadcast",
                # "detection": serialized,
            },
            status=status.HTTP_201_CREATED,
        )

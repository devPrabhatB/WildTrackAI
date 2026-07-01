from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from drf_spectacular.utils import extend_schema, OpenApiResponse
from .serializers import AnimalDetectionSerializer

@extend_schema(
    tags=["Detections"],
    request={
        "application/json": {
            "type": "object",
            "properties": {
                "animal_name": {"type": "string"},
                "confidence_score": {"type": "number"},
                "animal_id": {"type": "string"}  # optional; will be auto-generated if omitted
            },
            "required": ["animal_name", "confidence_score"]
        }
    },
    responses={201: OpenApiResponse(description="Saved detection")},
)
class AutoSaveDetectionView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        data = {
            "animal_name": request.data.get("animal_name"),
            "confidence_score": request.data.get("confidence_score"),
            # accept optional animal_id, but it’s not required
            "animal_id": request.data.get("animal_id", ""),
        }
        serializer = AnimalDetectionSerializer(data=data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        instance = serializer.save(user=request.user)
        return Response(AnimalDetectionSerializer(instance).data, status=status.HTTP_201_CREATED)

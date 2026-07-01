# backend/detections/views.py (append near other detection views)
from rest_framework.generics import RetrieveAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from drf_spectacular.utils import extend_schema, OpenApiResponse

from .models import AnimalDetection
from .serializers import AnimalDetectionSerializer


@extend_schema(
    tags=["Detections"],
    responses={
        200: OpenApiResponse(description="Latest detection for the authenticated user"),
        204: OpenApiResponse(description="No detections yet"),
    },
)
class LatestAnimalDetectionView(RetrieveAPIView):
    """
    GET /api/animals/latest
    Returns the most recent AnimalDetection for the authenticated user,
    or 204 No Content if none exist.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = AnimalDetectionSerializer

    def get(self, request, *args, **kwargs):
        qs = AnimalDetection.objects.filter(user=request.user).order_by("-created_at")
        latest = qs.first()
        if not latest:
            return Response(status=status.HTTP_204_NO_CONTENT)
        data = self.get_serializer(latest).data
        return Response(data, status=status.HTTP_200_OK)

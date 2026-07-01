# backend/detections/views_animals_read.py

from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from drf_spectacular.utils import extend_schema, OpenApiResponse, OpenApiParameter
from rest_framework.response import Response
from rest_framework import status
from .models import AnimalDetection
from .serializers import AnimalDetectionSerializer

@extend_schema(
    tags=["Detections"],
    responses={200: OpenApiResponse(description="List of all animal detections")},
)
class AllAnimalsListView(ListAPIView):
    """
    GET /api/animals
    Returns all AnimalDetection rows (shared/global, for analytics).
    """
    permission_classes = [IsAuthenticated]
    serializer_class = AnimalDetectionSerializer

    def get_queryset(self):
        return AnimalDetection.objects.all().order_by("-created_at")  # GLOBAL, not per-user

@extend_schema(
    tags=["Detections"],
    parameters=[
        OpenApiParameter(
            name="animal_name",
            required=True,
            type=str,
            description="Exact animal_name to filter by (e.g. 'cat')",
        ),
    ],
    responses={
        200: OpenApiResponse(description="List of detections filtered by animal_name"),
        400: OpenApiResponse(description="Missing or invalid animal_name"),
    },
)
class AnimalsByNameListView(ListAPIView):
    """
    GET /api/animals/by-name?animal_name=cat
    Returns all detections whose animal_name matches the given name (shared/global).
    """
    permission_classes = [IsAuthenticated]
    serializer_class = AnimalDetectionSerializer

    def get_queryset(self):
        qs = AnimalDetection.objects.all().order_by("-created_at")  # GLOBAL, not per-user
        animal_name = self.request.query_params.get("animal_name")
        if not animal_name:
            return qs.none()
        return qs.filter(animal_name=animal_name)

    def list(self, request, *args, **kwargs):
        animal_name = request.query_params.get("animal_name")
        if not animal_name:
            return Response(
                {"detail": "Query parameter 'animal_name' is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().list(request, *args, **kwargs)

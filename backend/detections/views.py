# detections/views.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from .serializers import AnimalDetectionSerializer
from drf_spectacular.utils import extend_schema, OpenApiExample, OpenApiResponse
from .services.bayes_density_model import predict_density


@extend_schema(
    tags=["Detections"],
    request=AnimalDetectionSerializer,
    responses={
        201: OpenApiResponse(description="Created"),
        400: OpenApiResponse(description="Validation error"),
        401: OpenApiResponse(description="Unauthorized"),
    },
    examples=[
        OpenApiExample(
            "Valid detection",
            value={"animal_id": "cat-001", "animal_name": "cat", "confidence_score": 0.93},
            request_only=True,
        )
    ],
)
class AnimalDetectCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]  # requires JWT access token

    def post(self, request, *args, **kwargs):
        serializer = AnimalDetectionSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        # Attach the current user
        instance = serializer.save(user=request.user)
        return Response(AnimalDetectionSerializer(instance).data, status=status.HTTP_201_CREATED)

from rest_framework.permissions import IsAuthenticated
from rest_framework.generics import ListAPIView, RetrieveAPIView
from rest_framework.exceptions import PermissionDenied
from drf_spectacular.utils import extend_schema, OpenApiParameter, OpenApiResponse
from .models import AnimalDetection
from .serializers import AnimalDetectionSerializer

@extend_schema(
    tags=["Detections"],
    parameters=[
        OpenApiParameter(name="animal_id", required=False, type=str, description="Filter by animal_id"),
    ],
    responses={200: OpenApiResponse(description="List of detections for the authenticated user")},
)
class MyDetectionsListView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = AnimalDetectionSerializer

    def get_queryset(self):
        qs = AnimalDetection.objects.filter(user=self.request.user).order_by('-created_at')
        animal_id = self.request.query_params.get('animal_id')
        if animal_id:
            qs = qs.filter(animal_id=animal_id)
        return qs

@extend_schema(
    tags=["Detections"],
    responses={
        200: OpenApiResponse(description="Detection detail"),
        404: OpenApiResponse(description="Not found"),
        403: OpenApiResponse(description="Forbidden"),
    },
)
class MyDetectionDetailView(RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = AnimalDetectionSerializer
    queryset = AnimalDetection.objects.all()
    lookup_url_kwarg = 'pk'  # default; included for clarity

    def get_object(self):
        obj = super().get_object()
        if obj.user_id != self.request.user.id:
            # Ensure users can only fetch their own detections
            raise PermissionDenied("You do not have permission to view this detection.")
        return obj
    
class PredictDensityView(APIView):
    def post(self, request):
        species = request.data.get("species")
        count = request.data.get("count")
        if not species or count is None:
            return Response({"error": "Missing species or count"}, status=400)
        try:
            # Always use species in lowercase if your .csv is stored as such
            result = predict_density(species.lower(), int(count))
            # result contains both 'label' and 'remark'
            return Response({
                "label": result["label"],
                "remark": result["remark"],
                "probabilities": result.get("probabilities", {}),
            })
        except Exception:
            return Response({
                "label": "UNKNOWN",
                "remark": "Prediction error.",
                "probabilities": {}
            }, status=200)

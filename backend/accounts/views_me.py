from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status
from drf_spectacular.utils import extend_schema
from .serializers import MeSerializer

@extend_schema(tags=["Account"], responses=MeSerializer)
class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(MeSerializer(request.user).data)

@extend_schema(tags=["Account"], request=MeSerializer, responses=MeSerializer)
class MeUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def put(self, request):
        ser = MeSerializer(request.user, data=request.data, partial=True)
        if ser.is_valid():
            ser.save()
            return Response(ser.data)
        return Response(ser.errors, status=status.HTTP_400_BAD_REQUEST)

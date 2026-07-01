from drf_spectacular.utils import extend_schema, OpenApiExample, OpenApiResponse
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.permissions import AllowAny
from .serializers import SignupSerializer
from .serializers import SigninSerializer

@extend_schema(
    tags=["Auth"],
    request=SignupSerializer,
    responses={
        201: OpenApiResponse(description="User created successfully."),
        400: OpenApiResponse(description="Validation errors."),
    },
    examples=[
        OpenApiExample(
            "Valid signup with first/last name",
            value={"email": "user@example.com", "password": "StrongPass123!", "first_name": "Alice", "last_name": "Walker"},
            request_only=True,
        ),
    ],
)
class SignupView(APIView):
    authentication_classes = []
    permission_classes = []

    def post(self, request, *args, **kwargs):
        serializer = SignupSerializer(data=request.data)
        if serializer.is_valid():
            user = serializer.save()
            return Response(
                {
                    "id": user.id,
                    "email": user.email,
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "message": "User created successfully.",
                },
                status=status.HTTP_201_CREATED,
            )
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    


@extend_schema(
    tags=["Auth"],
    request=SigninSerializer,
    responses={
        200: OpenApiResponse(description="Login successful: returns JWT tokens."),
        400: OpenApiResponse(description="Validation/authentication error."),
    },
    examples=[
        OpenApiExample(
            "Valid signin",
            value={"email": "user@example.com", "password": "StrongPass123!"},
            request_only=True,
        ),
    ],
)
class SigninView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []  # public endpoint

    def post(self, request, *args, **kwargs):
        serializer = SigninSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        user = serializer.validated_data['user']
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "id": user.id,
                "email": user.email,
                "refresh": str(refresh),
                "access": str(refresh.access_token),
            },
            status=status.HTTP_200_OK,
        )
    



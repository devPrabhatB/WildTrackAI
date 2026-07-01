# backend/detections/views_live.py

import os
import sys
from pathlib import Path
from django.conf import settings
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from drf_spectacular.utils import extend_schema, OpenApiResponse
from .process_runner import LiveDetectorProcess

# Resolve /detect_live.py located at project root (sibling of backend/)
DEFAULT_DETECT_SCRIPT = str(Path(settings.BASE_DIR).parent / "detect_live.py")

def _python_exec() -> str:
    # Use the current venv interpreter
    return sys.executable

@extend_schema(
    tags=["Live Detection"],
    responses={201: OpenApiResponse(description="Started"), 200: OpenApiResponse(description="Already running")}
)
class DetectLiveStartView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        # Allow overriding the script path from request if needed
        script_path = request.data.get("script_path", DEFAULT_DETECT_SCRIPT)

        # Prepare environment for the subprocess (pass API base and JWT)
        env = os.environ.copy()

        # Prefer token from DRF auth; fallback to Authorization header
        bearer_from_header = request.META.get("HTTP_AUTHORIZATION", "")
        bearer_token = ""
        if bearer_from_header.lower().startswith("bearer "):
            bearer_token = bearer_from_header.split(" ", 1)[1].strip()

        env["DETECT_AUTH_TOKEN"] = (
            getattr(getattr(request, "auth", None), "token", None) or bearer_token
        ) or ""

        # Base URL for the script to POST live detection events
        api_base = getattr(settings, "PUBLIC_API_BASE", None) or "http://127.0.0.1:8000/api"
        env["DETECT_API_BASE"] = api_base

        try:
            pid = LiveDetectorProcess.start(
                python_exec=_python_exec(),
                script_path=script_path,
                cwd=str(Path(script_path).parent),
                env=env,
            )
        except FileNotFoundError as e:
            return Response({"error": str(e), "script_path": script_path}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as e:
            return Response({"error": f"failed to start detect_live: {e}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

        status_obj = LiveDetectorProcess.status()
        return Response(
            {"message": "Detect live started", "pid": pid, "status": status_obj, "script_path": script_path},
            status=status.HTTP_201_CREATED if status_obj.get("running") else status.HTTP_200_OK,
        )

@extend_schema(tags=["Live Detection"])
class DetectLiveStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(LiveDetectorProcess.status())

@extend_schema(tags=["Live Detection"])
class DetectLiveStopView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        stopped = LiveDetectorProcess.stop()
        return Response({"stopped": stopped, "status": LiveDetectorProcess.status()})

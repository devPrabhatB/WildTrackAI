from django.contrib import admin
from django.urls import path, include
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api-auth/', include('rest_framework.urls')),

    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/schema.json', SpectacularAPIView.as_view(), name='schema-json'),
    path('api/schema.yaml', SpectacularAPIView.as_view(), name='schema-yaml'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    # Optional
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('api/', include('accounts.urls')),
    path('api/', include('detections.urls')),
    path('api/', include('chat.urls')),
    path("api/", include("accounts.urls")),
]

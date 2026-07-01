# detections/urls.py
from django.urls import path
from .views import AnimalDetectCreateView
from .views import MyDetectionsListView, MyDetectionDetailView, PredictDensityView
from .views_live import DetectLiveStartView, DetectLiveStatusView, DetectLiveStopView
from .views_stream import AutoSaveDetectionView
from .views_detect import AnimalDetectView
from .views_animals_read import AllAnimalsListView, AnimalsByNameListView
from .views_latest import LatestAnimalDetectionView

urlpatterns = [
    path('animal-detect', AnimalDetectCreateView.as_view(), name='animal-detect-create'),
      # GET list own detections (with optional ?animal_id=...)
    path('animal-detect/mine', MyDetectionsListView.as_view(), name='animal-detect-mine'),

    # GET detail for a single detection the user owns
    path('animal-detect/<int:pk>', MyDetectionDetailView.as_view(), name='animal-detect-detail'),

     path('detect-live/start', DetectLiveStartView.as_view(), name='detect-live-start'),
    path('detect-live/status', DetectLiveStatusView.as_view(), name='detect-live-status'),
    path('detect-live/stop', DetectLiveStopView.as_view(), name='detect-live-stop'),
    path('live-detections/save', AutoSaveDetectionView.as_view(), name='live-detections-save'),
    path("animal-detect", AnimalDetectView.as_view(), name="animal-detect"),
    path("animals", AllAnimalsListView.as_view(), name="all-animals"),
    path("animals/by-name", AnimalsByNameListView.as_view(), name="animals-by-name"),
    path("animals/latest", LatestAnimalDetectionView.as_view(), name="latest-animal-detection"),
    path("api/predict-density/", PredictDensityView.as_view()),
]

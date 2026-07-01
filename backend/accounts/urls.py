from django.urls import path
from .views import SignupView, SigninView
from django.urls import path
from .views_me import MeView, MeUpdateView

urlpatterns = [
    path('auth/signup', SignupView.as_view(), name='auth-signup'),
    path('auth/signin', SigninView.as_view(), name='auth-signin'),
    path("me", MeView.as_view(), name="me"),
    path("me/update", MeUpdateView.as_view(), name="me-update"),
]

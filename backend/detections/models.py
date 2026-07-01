from django.db import models
from django.contrib.auth.models import User

class AnimalDetection(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='animal_detections')
    # Make animal_id optional; backend will generate if missing
    animal_id = models.CharField(max_length=64, blank=True, default="")
    animal_name = models.CharField(max_length=128)
    confidence_score = models.FloatField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=['user', 'animal_id']),
            models.Index(fields=['created_at']),
        ]

    def __str__(self):
        return f'{self.animal_name} ({self.confidence_score:.2f}) by {self.user_id}'

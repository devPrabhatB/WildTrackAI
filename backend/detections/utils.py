# backend/detections/utils.py
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

def send_ws_event_to_user(user_id: int, payload: dict) -> None:
    """
    Send an arbitrary JSON payload to the per-user live detections group.
    Payload must contain a 'type' key so frontend can branch on it.
    """
    try:
        if not user_id:
            return

        channel_layer = get_channel_layer()
        if not channel_layer:
            return

        group_name = f"user_{user_id}_detections"

        async_to_sync(channel_layer.group_send)(
            group_name,
            {
                "type": "detection_event",  # handled by LiveDetectionsConsumer.detection_event
                "payload": payload,
            },
        )
    except Exception as e:
        print("[ws-error] send_ws_event_to_user:", repr(e), flush=True)

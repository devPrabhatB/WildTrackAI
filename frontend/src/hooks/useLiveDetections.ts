// src/hooks/useLiveDetections.ts
import { useEffect } from "react";

export interface DetectionEvent {
  type: "animal_detection";
  animal_name: string;
  animal_id: string;
  confidence_score: number;
  source?: string;
}

export function useLiveDetections(
  token: string | null,
  onDetection: (event: DetectionEvent) => void
) {
  useEffect(() => {
    if (!token) return;

    const wsUrl = `ws://127.0.0.1:8000/ws/detections/live?token=${encodeURIComponent(
      token
    )}`;
    const socket = new WebSocket(wsUrl);

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as DetectionEvent;
        if (data.type === "animal_detection") {
          onDetection(data);
        }
      } catch (e) {
        console.error("Invalid detection event", e);
      }
    };

    return () => {
      socket.close();
    };
  }, [token, onDetection]);
}

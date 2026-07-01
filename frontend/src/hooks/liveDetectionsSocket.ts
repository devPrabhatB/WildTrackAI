// liveDetectionsSocket.ts
const token = localStorage.getItem("access"); // or from your auth store

const wsUrl = `ws://127.0.0.1:8000/ws/detections/live?token=${encodeURIComponent(
  token ?? ""
)}`;

const liveDetectionsSocket = new WebSocket(wsUrl);

liveDetectionsSocket.onmessage = (event) => {
  const data = JSON.parse(event.data);

  if (data.type === "animal_detection") {
    // 1) Alert pop‑up
    window.alert(`A ${data.animal_name} has been detected`);

    // 2) Play notification sound
    const audio = new Audio("/sounds/animal-detected.mp3");
    audio.play().catch((err) => {
      console.warn("Audio play blocked by browser policy", err);
    });
  }
};

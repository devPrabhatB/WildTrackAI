import os
import sys
import time
from pathlib import Path
from typing import Optional, Tuple

import cv2
import numpy as np
import requests
from ultralytics import YOLO

# Config
API_BASE = os.getenv("DETECT_API_BASE", "http://127.0.0.1:8000").rstrip("/")
AUTH_TOKEN = os.getenv("DETECT_AUTH_TOKEN", "")

WEIGHTS = Path(__file__).resolve().parent / "runs/detect/train/weights/best.pt"

# iPhone
CAM_URL = os.getenv("DETECT_CAM_URL", "").strip()
CAM_INDEX = int(os.getenv("DETECT_CAM_INDEX", "0"))
CAM_BACKEND = cv2.CAP_AVFOUNDATION if sys.platform == "darwin" else 0

CONF_THRESHOLD = float(os.getenv("DETECT_CONF", "0.25"))
SAVE_THRESHOLD = float(os.getenv("DETECT_SAVE_MIN_CONF", "0.75"))

HTTP_TIMEOUT = float(os.getenv("DETECT_HTTP_TIMEOUT", "2.0"))

# Keep annotated window open this long after first save (seconds)
PERSIST_SECONDS = float(os.getenv("DETECT_PERSIST_SECONDS", "5.0"))

# Endpoint that accepts: { animal_id, animal_name, confidence_score }
ANIMAL_DETECT_ENDPOINT = f"{API_BASE}/animal-detect"

def log(*args):
    print("[detect_live]", *args, flush=True)

def make_animal_id(label: str) -> str:
    ts = time.strftime("%Y%m%d-%H%M%S", time.localtime())
    safe = "".join(c for c in label.lower() if c.isalnum() or c in ("-", "_"))
    return f"{safe}-{ts}-001"

def post_animal_detect(animal_id: str, animal_name: str, confidence: float) -> bool:
    headers = {"Content-Type": "application/json"}
    if AUTH_TOKEN:
        headers["Authorization"] = f"Bearer {AUTH_TOKEN}"  # change to "Token ..." if needed
    payload = {
        "animal_id": animal_id,
        "animal_name": animal_name,
        "confidence_score": round(float(confidence), 4),
    }
    try:
        r = requests.post(ANIMAL_DETECT_ENDPOINT, json=payload, headers=headers, timeout=HTTP_TIMEOUT)
        ok = 200 <= r.status_code < 300
        if not ok:
            log("POST failed", r.status_code, r.text[:200])
        return ok
    except Exception as e:
        log("POST error", e)
        return False

def best_detection(result, names: dict) -> Optional[Tuple[str, float]]:
    boxes = getattr(result, "boxes", None)
    if boxes is None:
        return None
    try:
        confs = boxes.conf.detach().cpu().numpy() if hasattr(boxes.conf, "detach") else np.array(boxes.conf)
        if confs.size == 0:
            return None
        idx = int(np.argmax(confs))
        cls_tensor = boxes.cls
        cls_id = int(cls_tensor[idx].item() if hasattr(cls_tensor[idx], "item") else cls_tensor[idx])
        conf = float(confs[idx])
        label = names.get(cls_id, f"class_{cls_id}")
        return label, conf
    except Exception as e:
        log("best_detection error:", e)
        return None

def open_capture():
    if CAM_URL:
        log("Opening IP camera:", CAM_URL)
        cap = cv2.VideoCapture(CAM_URL)
        try:
            cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        except Exception:
            pass
        return cap
    else:
        log(f"Opening local camera index {CAM_INDEX} backend {CAM_BACKEND}")
        return cv2.VideoCapture(CAM_INDEX, CAM_BACKEND) if CAM_BACKEND else cv2.VideoCapture(CAM_INDEX)

def main():
    log("API_BASE:", API_BASE)
    log("ANIMAL_DETECT_ENDPOINT:", ANIMAL_DETECT_ENDPOINT)
    log("AUTH_TOKEN present:", bool(AUTH_TOKEN))
    log("WEIGHTS:", WEIGHTS, "exists:", WEIGHTS.exists())
    if not WEIGHTS.exists():
        log("ERROR: Weights file not found.")
        sys.exit(1)

    try:
        model = YOLO(str(WEIGHTS))
    except Exception as e:
        log("ERROR loading model:", e)
        sys.exit(1)

    cap = open_capture()
    if not cap.isOpened():
        log("ERROR: Camera/stream failed to open.")
        sys.exit(1)

    window_title = "WildTrackAI (press 'q' to quit)"

    saved_once = False
    persist_until = None  # type: Optional[float]

    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break

            results = model(frame, imgsz=640, conf=CONF_THRESHOLD)
            result0 = results[0]
            annotated = result0.plot()

            if not saved_once:
                names = getattr(model, "names", {}) or {}
                bd = best_detection(result0, names)
                if bd:
                    label, conf = bd
                    if conf >= SAVE_THRESHOLD:
                        animal_id = make_animal_id(label)
                        ok = post_animal_detect(animal_id, label, conf)
                        if ok:
                            log(f"Saved first detection: {animal_id} {label} {conf:.2f}")
                            saved_once = True
                            persist_until = time.time() + PERSIST_SECONDS
                        else:
                            log(f"Save failed for first detection: {animal_id} {label} {conf:.2f}")

            cv2.imshow(window_title, annotated)

            # If saved once, keep window alive until persist deadline
            if saved_once and persist_until is not None:
                if time.time() >= persist_until:
                    break

            # Manual quit
            if cv2.waitKey(1) & 0xFF == ord("q"):
                break

    except KeyboardInterrupt:
        pass
    finally:
        cap.release()
        try:
            cv2.destroyAllWindows()
        except Exception:
            pass

if __name__ == "__main__":
    main()

# detect_video.py
"""
YOLOv8 video (or webcam) inference using OpenCV.

Usage examples
--------------
1️⃣  Video file
    python detect_video.py --source videos/safari.mp4

2️⃣  Built-in webcam
    python detect_video.py --source 0
"""

import cv2
import argparse
import pathlib
from ultralytics import YOLO


# ------------------------------------------------------------
# Default configuration – edit if your paths are different
# ------------------------------------------------------------
DEFAULT_WEIGHTS = pathlib.Path("runs/detect/train/weights/best.pt")
DEFAULT_SOURCE  = "0"          # "0" → webcam, or path/to/video.mov
IMG_SIZE        = 640          # resize frames before inference
CONF_THRES      = 0.25         # confidence threshold
DEVICE          = "mps"        # "mps" for Apple-GPU; "cpu" or CUDA index otherwise
# ------------------------------------------------------------


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="YOLOv8 video detection")
    parser.add_argument(
        "--weights", "-w",
        default=str(DEFAULT_WEIGHTS),
        help="Path to .pt weight file"
    )
    parser.add_argument(
        "--source", "-s",
        default=DEFAULT_SOURCE,
        help='Video source: "0" for webcam or path to video file'
    )
    parser.add_argument(
        "--imgsz", "-i",
        default=IMG_SIZE,
        type=int,
        help="Inference image size (pixels)"
    )
    parser.add_argument(
        "--conf", "-c",
        default=CONF_THRES,
        type=float,
        help="Confidence threshold"
    )
    return parser.parse_args()


def main():
    args = parse_args()
    weights = pathlib.Path(args.weights)
    if not weights.exists():
        raise FileNotFoundError(f"weights file not found → {weights}")

    # 1. Load YOLO model
    model = YOLO(str(weights))

    # 2. Open video capture
    source = 0 if args.source == "0" else args.source
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        raise IOError(f"cannot open video source: {args.source}")

    # 3. Output writer (optional): same resolution & FPS as input
    writer = None
    fourcc = cv2.VideoWriter_fourcc(*"mp4v")
    if isinstance(source, str):                 # file input → save annotated video
        out_path = pathlib.Path(source).with_name(
            pathlib.Path(source).stem + "_pred.mp4"
        )
        w, h = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)), int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        fps   = cap.get(cv2.CAP_PROP_FPS) or 30
        writer = cv2.VideoWriter(str(out_path), fourcc, fps, (w, h))
        print(f"🔄 Saving annotated video → {out_path}")

    print("🚀 Press q to quit")
    while True:
        ret, frame = cap.read()
        if not ret:
            break

        # 4. Inference
        results = model(frame, imgsz=args.imgsz, conf=args.conf, device=DEVICE)

        # 5. Draw boxes & labels
        annotated = results[0].plot()

        # 6. Display
        cv2.imshow("WildTrackAI – Video Detection", annotated)
        if writer:
            writer.write(annotated)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    if writer:
        writer.release()
    cv2.destroyAllWindows()
    print("✅ Finished")


if __name__ == "__main__":
    main()

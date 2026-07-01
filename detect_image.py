# detect_image.py
from ultralytics import YOLO
import cv2
import sys
import pathlib

# ----------------- configuration -----------------
WEIGHTS   = pathlib.Path("runs/detect/train/weights/best.pt")
IMG_PATH  = pathlib.Path("images/tiger.jpg")         
OUT_PATH  = pathlib.Path("pred_sample.jpg")    
IMG_SIZE  = 640                                
CONF_TH   = 0.25                              
DEVICE    = "mps"                              
# -------------------------------------------------

def main():
    if not WEIGHTS.exists():
        sys.exit(f"❌  Weights not found: {WEIGHTS}")

    # 1. Load model
    model = YOLO(str(WEIGHTS))

    # 2. Read image
    img = cv2.imread(str(IMG_PATH))
    if img is None:
        sys.exit(f"❌  Could not read image: {IMG_PATH}")

    # 3. Inference
    results = model(img, imgsz=IMG_SIZE, conf=CONF_TH, device=DEVICE)
    annotated = results[0].plot()   # overlays boxes & class labels

    # 4. Save and display
    cv2.imwrite(str(OUT_PATH), annotated)
    print(f"✅  Saved annotated image ➜ {OUT_PATH}")

    cv2.imshow("YOLOv8 Detection", annotated)
    cv2.waitKey(0)
    cv2.destroyAllWindows()

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
Live Dog/Cat audio detection (3-channel features: mel + delta + delta2).

- Make sure these paths point to the checkpoint you just trained.
- This script matches the training architecture (conv: 32→64→128, in_channels=3).

Run:
  pip install torch torchaudio librosa sounddevice numpy
  python detect_audio.py
Stop with Ctrl-C.
"""

import numpy as np
import librosa
import sounddevice as sd
import torch
import torch.nn as nn

# =========================
# Config
# =========================
SR, N_MELS = 16000, 128
BLOCK_SECONDS = 2.0
BLOCKSIZE = int(SR * BLOCK_SECONDS)
TARGET_T = 512  # must match training

# Update these to your exact run
WEIGHTS = "runs/audio/dogs_cats_audio/audio_dog_cat_v1/audio_cnn.pth"
LABELS  = "runs/audio/dogs_cats_audio/audio_dog_cat_v1/labels.npy"

# =========================
# Labels and model
# =========================
CLASSES = np.load(LABELS, allow_pickle=True)

class AudioCNN3(nn.Module):
    def __init__(self, n_cls):
        super().__init__()
        self.conv = nn.Sequential(
            nn.Conv2d(3,32,3,padding=1), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(32,64,3,padding=1), nn.ReLU(), nn.MaxPool2d(2),
            nn.Conv2d(64,128,3,padding=1), nn.ReLU(),
            nn.AdaptiveAvgPool2d(1)
        )
        self.head = nn.Sequential(
            nn.Dropout(0.4),
            nn.Linear(128, n_cls)
        )
    def forward(self,x):
        x = self.conv(x)                 # (B,128,1,1)
        x = x.squeeze(-1).squeeze(-1)    # (B,128)
        return self.head(x)              # (B,n_cls)

device = "cpu"
model = AudioCNN3(n_cls=len(CLASSES))
state = torch.load(WEIGHTS, map_location=device)
model.load_state_dict(state)   # strict=True; layer names match training
model.eval()

# =========================
# Feature extraction (3-ch)
# =========================
def features_3ch(y: np.ndarray):
    mel = librosa.feature.melspectrogram(
        y=y, sr=SR, n_fft=1024, hop_length=256,
        n_mels=N_MELS, fmin=20, fmax=8000
    )
    mel_db = librosa.power_to_db(mel + 1e-10, ref=np.max).astype(np.float32)  # (128,T)
    d1 = librosa.feature.delta(mel_db)
    d2 = librosa.feature.delta(mel_db, order=2)
    x3 = np.stack([mel_db, d1, d2], axis=0).astype(np.float32)  # (3,128,T)
    return x3

def pad_trim_T_3ch(x3: np.ndarray, target_T: int = TARGET_T) -> np.ndarray:
    T = x3.shape[-1]
    if T == target_T:
        return x3
    if T < target_T:
        pad = np.zeros((x3.shape[0], x3.shape[1], target_T - T), dtype=x3.dtype)
        return np.concatenate([x3, pad], axis=2)
    s = (T - target_T) // 2
    return x3[:, :, s:s+target_T]

# =========================
# Inference
# =========================
def classify_wave(wav: np.ndarray):
    x3 = features_3ch(wav)               # (3,128,T)
    x3 = pad_trim_T_3ch(x3, TARGET_T)    # (3,128,512)
    x  = torch.tensor(x3)[None]          # (1,3,128,512)
    x  = (x - x.mean()) / (x.std() + 1e-6)
    with torch.no_grad():
        p = torch.softmax(model(x), dim=1)[0].numpy()
    i = int(np.argmax(p))
    return CLASSES[i], float(p[i])

# =========================
# Live stream loop
# =========================
print(f"Listening… SR={SR}, window={BLOCK_SECONDS:.1f}s (blocksize={BLOCKSIZE})  Ctrl-C to stop.")

def cb(indata, frames, time, status):
    if status:
        print(status)
    mono = indata[:, 0].copy()
    if len(mono) < BLOCKSIZE:
        mono = np.pad(mono, (0, BLOCKSIZE - len(mono)))
    elif len(mono) > BLOCKSIZE:
        mono = mono[:BLOCKSIZE]
    label, conf = classify_wave(mono)
    print(f"{str(label):>8}: {conf:.2f}")

with sd.InputStream(
    channels=1,
    samplerate=SR,
    blocksize=BLOCKSIZE,
    dtype='float32',
    callback=cb
):
    import time
    try:
        while True:
            time.sleep(0.1)
    except KeyboardInterrupt:
        print("\nStopped.")

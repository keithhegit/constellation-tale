"""把 raw/spin-gun.mp4 抽成 30fps 序列帧 → 绿幕抠图 → 统一裁剪 → WebP，
输出到 web/assets/animations/intro_h1/（覆盖原出场动画）。"""
from __future__ import annotations
import os, sys, subprocess, shutil
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
import numpy as np
from chroma_key import chroma_key

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.join(ROOT, "web", "assets")
TMP = os.path.join(ROOT, "tmp_frames")

TOL = 60
SOFT = 50
SPILL = 8


def main():
    src = os.path.join(RAW, "spin-gun.mp4")
    raw_dir = os.path.join(TMP, "spin_gun_raw")
    out_dir = os.path.join(OUT, "animations", "intro_h1")
    max_height = 720

    if os.path.isdir(raw_dir):
        shutil.rmtree(raw_dir)
    os.makedirs(raw_dir, exist_ok=True)
    if os.path.isdir(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(out_dir, exist_ok=True)

    print(f"=== spin-gun.mp4 → intro_h1 ===")
    cmd = [
        "ffmpeg", "-y", "-i", src,
        "-vf", f"fps=30,scale=-2:{max_height}:flags=lanczos",
        "-loglevel", "error",
        os.path.join(raw_dir, "f_%04d.png"),
    ]
    print(f"  ffmpeg 抽 30fps 帧 → {raw_dir}")
    subprocess.run(cmd, check=True)
    frames = sorted(f for f in os.listdir(raw_dir) if f.endswith(".png"))
    print(f"  共 {len(frames)} 帧")

    # 抠图 + 用所有帧的并集 bbox 做统一裁剪（动画不跳动）
    bboxes = []
    keyed = []
    for fn in frames:
        img = Image.open(os.path.join(raw_dir, fn))
        ck = chroma_key(img, tol=TOL, soft=SOFT, spill_keep=SPILL)
        arr = np.array(ck)
        alpha = arr[..., 3]
        mask = alpha > 8
        if mask.any():
            ys, xs = np.where(mask)
            bboxes.append((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
        keyed.append(ck)

    x0 = min(b[0] for b in bboxes)
    y0 = min(b[1] for b in bboxes)
    x1 = max(b[2] for b in bboxes)
    y1 = max(b[3] for b in bboxes)
    pad = 2
    w, h = keyed[0].size
    x0 = max(0, x0 - pad); y0 = max(0, y0 - pad)
    x1 = min(w, x1 + pad); y1 = min(h, y1 + pad)
    crop = (x0, y0, x1, y1)
    print(f"  统一裁剪 box={crop}  最终尺寸={x1-x0}x{y1-y0}")

    total_bytes = 0
    for i, ck in enumerate(keyed):
        cropped = ck.crop(crop)
        path = os.path.join(out_dir, f"frame_{i:03d}.webp")
        cropped.save(path, "WEBP", quality=82, method=6)
        total_bytes += os.path.getsize(path)
    print(f"  ✓ 输出 {len(keyed)} 帧到 {os.path.relpath(out_dir, ROOT)}")
    print(f"  总大小 {total_bytes/1024/1024:.2f} MB")

    shutil.rmtree(raw_dir)
    print("完成 ✅")


if __name__ == "__main__":
    main()

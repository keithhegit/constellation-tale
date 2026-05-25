"""
视频转 30fps 序列帧 + 绿幕抠图 + trim + 缩放。

输出到 web/assets/animations/<name>/frame_xxx.png
"""
from __future__ import annotations
import os, sys, subprocess, shutil
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from chroma_key import chroma_key, trim_alpha

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.join(ROOT, "web", "assets")
TMP = os.path.join(ROOT, "tmp_frames")

TOL = 60
SOFT = 50
SPILL = 8


def extract_30fps(src: str, out_dir: str, max_height: int):
    """用 ffmpeg 抽 30fps 序列帧，先缩到 max_height。"""
    if os.path.isdir(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(out_dir, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-i", src,
        "-vf", f"fps=30,scale=-2:{max_height}:flags=lanczos",
        "-loglevel", "error",
        os.path.join(out_dir, "f_%04d.png"),
    ]
    print(f"  ffmpeg抽帧 → {out_dir}")
    subprocess.run(cmd, check=True)
    return sorted(f for f in os.listdir(out_dir) if f.endswith(".png"))


def process_video(name: str, src_name: str, dst_subdir: str, max_height: int = 720):
    src = os.path.join(RAW, src_name)
    raw_dir = os.path.join(TMP, f"{name}_raw")
    out_dir = os.path.join(OUT, "animations", dst_subdir)
    if os.path.isdir(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(out_dir, exist_ok=True)

    print(f"\n=== {name} ({src_name}) ===")
    frames = extract_30fps(src, raw_dir, max_height)
    print(f"  共 {len(frames)} 帧，开始抠图…")

    # 第一遍：抠图后记录所有帧的非透明 bbox，用并集做统一裁剪
    # 这样动画播放时画面不会跳来跳去
    import numpy as np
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

    if not bboxes:
        raise RuntimeError("所有帧都全透明？")

    x0 = min(b[0] for b in bboxes)
    y0 = min(b[1] for b in bboxes)
    x1 = max(b[2] for b in bboxes)
    y1 = max(b[3] for b in bboxes)
    # 加 2 像素 padding
    pad = 2
    w, h = keyed[0].size
    x0 = max(0, x0 - pad)
    y0 = max(0, y0 - pad)
    x1 = min(w, x1 + pad)
    y1 = min(h, y1 + pad)
    crop_box = (x0, y0, x1, y1)
    print(f"  统一裁剪 box={crop_box}  最终尺寸={x1-x0}x{y1-y0}")

    total_bytes = 0
    for i, ck in enumerate(keyed):
        cropped = ck.crop(crop_box)
        path = os.path.join(out_dir, f"frame_{i:03d}.webp")
        cropped.save(path, "WEBP", quality=82, method=6)
        total_bytes += os.path.getsize(path)
    print(f"  ✓ 输出 {len(keyed)} 帧到 {os.path.relpath(out_dir, ROOT)}")
    print(f"  总大小 {total_bytes/1024/1024:.2f} MB")

    # 清理临时帧
    shutil.rmtree(raw_dir)


def main():
    # 出场动画：720 高度（角色面板时占大半屏幕）
    process_video("intro_h1", "1号女主角出场动画.mp4", "intro_h1", max_height=720)
    # 大招动画：480 高度足够（只在屏幕右下方播放）
    process_video("ult_h1", "1号女主角大招动画.mp4", "ult_h1", max_height=480)
    print("\n视频处理完成 ✅")


if __name__ == "__main__":
    main()

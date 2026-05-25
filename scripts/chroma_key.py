"""
绿幕抠图工具（chroma key）。

核心思想：
- 用 G - max(R, B) 作为"绿度"度量；该值越大越偏绿幕。
- 阈值 tol：超过则完全透明；tol-soft 到 tol 区间内做线性渐变（软边缘）。
- 去溢色：把残余绿色像素的 G 分量限制到 max(R, B)+spill_keep。
- trim：裁剪掉外围全透明的像素，让 sprite 紧贴主体。

所有素材使用同一套参数即可，因素材都是同一种亮绿底色。
"""

from __future__ import annotations
import numpy as np
from PIL import Image


def chroma_key(
    img: Image.Image,
    tol: int = 60,
    soft: int = 50,
    spill_keep: int = 8,
) -> Image.Image:
    """
    把绿幕图转为透明背景 RGBA。

    tol:  绿度阈值，>= tol 完全透明
    soft: 软边缘宽度，tol - soft <= greenness < tol 做线性 alpha 渐变
    spill_keep: 去溢色后保留的绿度差（避免主体绿色物体被完全抽掉）
    """
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.float32)
    r, g, b, a = arr[..., 0], arr[..., 1], arr[..., 2], arr[..., 3]

    rb_max = np.maximum(r, b)
    greenness = g - rb_max

    # alpha 计算
    full_trans = greenness >= tol
    soft_zone = (greenness >= tol - soft) & (~full_trans)
    alpha = a.copy()
    alpha[full_trans] = 0
    if soft > 0:
        ratio = (tol - greenness[soft_zone]) / soft  # 0..1
        alpha[soft_zone] = a[soft_zone] * ratio

    # 去溢色：把残余绿色像素 G 限制到 max(R,B)+spill_keep
    excess = greenness - spill_keep
    spill_mask = excess > 0
    g[spill_mask] = rb_max[spill_mask] + spill_keep

    out = np.stack([r, g, b, alpha], axis=-1)
    out = np.clip(out, 0, 255).astype(np.uint8)
    return Image.fromarray(out, "RGBA")


def trim_alpha(img: Image.Image, pad: int = 2, alpha_threshold: int = 8) -> Image.Image:
    """裁掉外围 alpha < threshold 的空白像素，再加 pad 像素的边距。"""
    arr = np.array(img.convert("RGBA"))
    alpha = arr[..., 3]
    mask = alpha > alpha_threshold
    if not mask.any():
        return img
    ys, xs = np.where(mask)
    y0, y1 = max(0, ys.min() - pad), min(arr.shape[0], ys.max() + 1 + pad)
    x0, x1 = max(0, xs.min() - pad), min(arr.shape[1], xs.max() + 1 + pad)
    return img.crop((x0, y0, x1, y1))


def split_grid(
    img: Image.Image, rows: int, cols: int, gutter: int = 0
) -> list[list[Image.Image]]:
    """把图按 rows x cols 等分。gutter 是每个 cell 内向内的裁剪边距。"""
    w, h = img.size
    cw, ch = w // cols, h // rows
    result = []
    for r in range(rows):
        row = []
        for c in range(cols):
            x0 = c * cw + gutter
            y0 = r * ch + gutter
            x1 = (c + 1) * cw - gutter
            y1 = (r + 1) * ch - gutter
            row.append(img.crop((x0, y0, x1, y1)))
        result.append(row)
    return result


def process(
    img: Image.Image,
    tol: int = 60,
    soft: int = 50,
    spill_keep: int = 8,
    do_trim: bool = True,
    pad: int = 2,
) -> Image.Image:
    """完整流程：抠图 + 裁剪。"""
    out = chroma_key(img, tol=tol, soft=soft, spill_keep=spill_keep)
    if do_trim:
        out = trim_alpha(out, pad=pad)
    return out

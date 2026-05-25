"""
一键处理所有静态素材（PNG）：
- 单体绿幕图：抠图 + trim
- 网格图：先切割再抠图（子弹/加成/敌方小兵/大招序列帧）
- 输出到 web/assets/

视频抽帧用 scripts/process_video.py。
"""
from __future__ import annotations
import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from PIL import Image
from chroma_key import process, split_grid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.join(ROOT, "web", "assets")

# 注意：素材中 BOSS1（绿色机甲）和 1号女主角的紫色枪 都有自发光，
# 但我们用同一组绿幕参数处理；BOSS1 的绿色光晕会被去溢色压低（可接受，机甲外形完整）。
TOL = 60
SOFT = 50
SPILL = 8


def save_png(img: Image.Image, path: str):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "PNG", optimize=True)
    print(f"  ✓ {os.path.relpath(path, ROOT)}  {img.size}")


def maybe_resize_max(img: Image.Image, max_side: int) -> Image.Image:
    """如果长边大于 max_side，按比例缩放，避免素材过大。"""
    w, h = img.size
    m = max(w, h)
    if m <= max_side:
        return img
    s = max_side / m
    return img.resize((int(w * s), int(h * s)), Image.LANCZOS)


def proc_single(src_name: str, dst_rel: str, max_side: int | None = None):
    src = os.path.join(RAW, src_name)
    print(f"[single] {src_name}")
    img = Image.open(src)
    out = process(img, tol=TOL, soft=SOFT, spill_keep=SPILL)
    if max_side:
        out = maybe_resize_max(out, max_side)
    save_png(out, os.path.join(OUT, dst_rel))


def proc_grid(
    src_name: str,
    dst_dir: str,
    rows: int,
    cols: int,
    name_fn=None,
    max_side: int | None = None,
    gutter: int = 0,
):
    src = os.path.join(RAW, src_name)
    print(f"[grid {rows}x{cols}] {src_name}")
    img = Image.open(src)
    cells = split_grid(img, rows, cols, gutter=gutter)
    for r, row in enumerate(cells):
        for c, cell in enumerate(row):
            out = process(cell, tol=TOL, soft=SOFT, spill_keep=SPILL)
            if max_side:
                out = maybe_resize_max(out, max_side)
            name = name_fn(r, c) if name_fn else f"r{r}_c{c}.png"
            save_png(out, os.path.join(OUT, dst_dir, name))


def main():
    os.makedirs(OUT, exist_ok=True)

    # ===== 单体角色与战斗机 =====
    proc_single("1号女主角.png", "characters/heroine_1.png", max_side=720)
    proc_single("2号女主角.png", "characters/heroine_2.png", max_side=720)
    proc_single("1号女主角的战斗机.png", "ships/player_h1.png", max_side=512)

    # ===== BOSS =====
    proc_single("敌方boss战机.png", "bosses/boss_1.png", max_side=720)
    proc_single("敌方boss战机2.png", "bosses/boss_2.png", max_side=720)

    # ===== 敌方小兵：4x4 = 16 种 =====
    proc_grid(
        "敌方小兵战机.png",
        "enemies",
        rows=4,
        cols=4,
        name_fn=lambda r, c: f"mob_{r}_{c}.png",
        max_side=200,
        gutter=4,  # 切掉网格虚线
    )

    # ===== 子弹：4x4。
    # 行0/2 是发光球（小型），行1/3 是梭弹（长型）。
    # 列：0红 1黄 2蓝 3紫；行2/3 第二组：0粉 1青 2橙 3淡紫。
    # 玩家用紫色（row 0/1, col 3），其他给敌人。 =====
    color_names = [
        ["red", "yellow", "blue", "purple"],
        ["red", "yellow", "blue", "purple"],
        ["pink", "cyan", "orange", "violet"],
        ["pink", "cyan", "orange", "violet"],
    ]
    shape_names = ["ball", "shuttle", "ball", "shuttle"]

    def bullet_name(r, c):
        return f"{shape_names[r]}_{color_names[r][c]}.png"

    proc_grid(
        "子弹.png",
        "bullets",
        rows=4,
        cols=4,
        name_fn=bullet_name,
        max_side=96,
    )

    # ===== 加成：1x3，S/W/P =====
    proc_grid(
        "加成.png",
        "powerups",
        rows=1,
        cols=3,
        name_fn=lambda r, c: f"{['S','W','P'][c]}.png",
        max_side=96,
    )

    # ===== 大招序列帧战斗机：1x4 =====
    proc_grid(
        "1号女主角的战斗机的大招动画序列帧.png",
        "animations/ult_h1_ship",
        rows=1,
        cols=4,
        name_fn=lambda r, c: f"frame_{c:02d}.png",
        max_side=512,
    )

    # ===== 音频文件直接复制 =====
    import shutil
    audio_src = os.path.join(RAW, "1号女主角大招动画音频.MP3")
    audio_dst = os.path.join(OUT, "audio", "ult_h1.mp3")
    os.makedirs(os.path.dirname(audio_dst), exist_ok=True)
    shutil.copy(audio_src, audio_dst)
    print(f"  ✓ audio: {os.path.relpath(audio_dst, ROOT)}")

    print("\n静态素材全部处理完成 ✅")


if __name__ == "__main__":
    main()

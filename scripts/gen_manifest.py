"""扫描 web/assets/ 生成 manifest.json，列出所有需要预加载的资源。"""
import os, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "web", "assets")
OUT = os.path.join(ROOT, "web", "assets", "manifest.json")

def collect(rel):
    abs_dir = os.path.join(ASSETS, rel)
    if not os.path.isdir(abs_dir):
        return []
    items = []
    for name in sorted(os.listdir(abs_dir)):
        path = os.path.join(abs_dir, name)
        if os.path.isfile(path) and not name.startswith(".") and name != "manifest.json":
            items.append(f"assets/{rel}/{name}")
    return items

manifest = {
    "images": {
        "characters": {
            "heroine_1": "assets/characters/heroine_1.png",
            "heroine_2": "assets/characters/heroine_2.png",
        },
        "ships": {
            "player_h1": "assets/ships/player_h1.png",
        },
        "bosses": {
            "boss_1": "assets/bosses/boss_1.png",
            "boss_2": "assets/bosses/boss_2.png",
        },
        "enemies": collect("enemies"),
        "bullets": collect("bullets"),
        "powerups": {
            "S": "assets/powerups/S.png",
            "W": "assets/powerups/W.png",
            "P": "assets/powerups/P.png",
        },
    },
    "animations": {
        "intro_h1": collect("animations/intro_h1"),
        "ult_h1": collect("animations/ult_h1"),
        "ult_h1_ship": collect("animations/ult_h1_ship"),
    },
    "audio": {
        "ult_h1": "assets/audio/ult_h1.mp3",
        "bgm":    "assets/audio/bgm.mp3",
    },
}

with open(OUT, "w") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)

# 统计
total = 0
def count(x):
    global total
    if isinstance(x, dict):
        for v in x.values(): count(v)
    elif isinstance(x, list):
        for v in x: count(v)
    elif isinstance(x, str):
        total += 1
count(manifest)
print(f"manifest -> {OUT}")
print(f"共 {total} 个资源文件")

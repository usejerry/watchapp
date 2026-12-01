#!/usr/bin/env python3
"""
将 terrarium/art/dist 与 terrarium/core 同步到 HarmonyOS Lite Wearable 原生工程：
1. 背景图转为高画质圆屏黑底 JPG（极快解码、体积减少 80%）。
2. 透明植物/摆件/UI 图标复制到 common/img/，并为 3 只小生物生成 _left/_right 镜像图（适配 Lite Wearable 无 scaleX(-1)）。
3. 合成 114x114 应用桌面图标 resources/base/media/icon.png。
4. 同步 catalog.js 与兼容 JerryScript 的 engine.js 到 common/。
"""

import shutil
from pathlib import Path
from PIL import Image, ImageOps

NATIVE_DIR = Path(__file__).resolve().parent
TERRARIUM_DIR = NATIVE_DIR.parent
DIST_DIR = TERRARIUM_DIR / "art" / "dist"
CORE_DIR = TERRARIUM_DIR / "core"

COMMON_DIR = NATIVE_DIR / "entry" / "src" / "main" / "js" / "MainAbility" / "common"
IMG_DIR = COMMON_DIR / "img"
ICON_PATH = NATIVE_DIR / "entry" / "src" / "main" / "resources" / "base" / "media" / "icon.png"


def composite_on_black_jpg(src_png: Path, dst_jpg: Path, quality: int = 86) -> None:
    img = Image.open(src_png).convert("RGBA")
    bg = Image.new("RGBA", img.size, (0, 0, 0, 255))
    bg.alpha_composite(img)
    bg.convert("RGB").save(dst_jpg, format="JPEG", quality=quality, optimize=True)


def build_app_icon() -> None:
    day_bg = Image.open(DIST_DIR / "bg_moss_day.png").convert("RGBA")
    plant = Image.open(DIST_DIR / "plant_bear_paw.png").convert("RGBA").resize((176, 176), Image.Resampling.LANCZOS)
    frog = Image.open(DIST_DIR / "critter_tree_frog.png").convert("RGBA").resize((104, 104), Image.Resampling.LANCZOS)

    canvas = day_bg.copy()
    canvas.alpha_composite(plant, (233 - 88, 248 - 140))
    canvas.alpha_composite(frog, (298 - 52, 314 - 72))
    icon = canvas.resize((114, 114), Image.Resampling.LANCZOS)
    ICON_PATH.parent.mkdir(parents=True, exist_ok=True)
    icon.save(ICON_PATH, optimize=True)


def sync_js_compat() -> None:
    shutil.copy2(CORE_DIR / "catalog.js", COMMON_DIR / "catalog.js")
    engine_code = (CORE_DIR / "engine.js").read_text(encoding="utf-8")
    # 将 ES2020 可选链 / 空值合并降级为 Lite Wearable JerryScript 100% 兼容语法
    engine_code = (
        engine_code
        .replace("raw.humidity ?? base.humidity", "raw.humidity !== undefined && raw.humidity !== null ? raw.humidity : base.humidity")
        .replace("raw.fogLevel ?? base.fogLevel", "raw.fogLevel !== undefined && raw.fogLevel !== null ? raw.fogLevel : base.fogLevel")
        .replace("raw.stats?.totalDewHarvested", "(raw.stats && raw.stats.totalDewHarvested)")
        .replace("raw.stats?.totalSprays", "(raw.stats && raw.stats.totalSprays)")
        .replace("raw.stats?.totalWipes", "(raw.stats && raw.stats.totalWipes)")
    )
    (COMMON_DIR / "engine.js").write_text(engine_code, encoding="utf-8")


def main() -> None:
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    for old in IMG_DIR.glob("*"):
        old.unlink()

    # 1. 昼/夜背景转圆屏黑底 JPG（大幅减轻手表解码与包体压力）
    bg_stems = {
        "bg_moss_day", "bg_moss_night",
        "bg_desert_day", "bg_desert_night",
        "bg_sakura_day", "bg_sakura_night",
        "bg_coral_day", "bg_coral_night",
        "bg_aurora_day", "bg_aurora_night",
    }
    for stem in sorted(bg_stems):
        src_bg = DIST_DIR / f"{stem}.png"
        if src_bg.exists():
            composite_on_black_jpg(src_bg, IMG_DIR / f"{stem}.jpg", quality=88)

    # 2. 复制透明 PNG（植物、摆件、UI、雾气、透明圆形缩略图、小生物序列帧）
    critters = {
        "critter_tree_frog", "critter_ladybug", "critter_firefly",
        "critter_sakura_butterfly", "critter_sand_gecko", "critter_crystal_snail"
    }
    for png in sorted(DIST_DIR.glob("*.png")):
        stem = png.stem
        if stem in bg_stems:
            continue
        matched_seq = False
        for c in critters:
            if stem.startswith(c + "_f") and len(stem) == len(c) + 3 and stem[-1].isdigit():
                idx = stem[-1]
                img = Image.open(png).convert("RGBA")
                img.save(IMG_DIR / f"{c}_l{idx}.png", optimize=True)
                ImageOps.mirror(img).save(IMG_DIR / f"{c}_r{idx}.png", optimize=True)
                matched_seq = True
                break
        if matched_seq:
            continue
        if stem in critters:
            # 原始图默认朝左，生成 _left 与水平镜像 _right（供图鉴预览）
            img = Image.open(png).convert("RGBA")
            img.save(IMG_DIR / f"{stem}_left.png", optimize=True)
            ImageOps.mirror(img).save(IMG_DIR / f"{stem}_right.png", optimize=True)
        else:
            shutil.copy2(png, IMG_DIR / png.name)

    # 3. 合成手表应用图标
    build_app_icon()

    # 4. 同步核心 JS
    sync_js_compat()

    total_kb = sum(p.stat().st_size for p in IMG_DIR.glob("*")) / 1024
    print(f"同步完成！native/common/img 共 {len(list(IMG_DIR.glob('*')))} 个图像文件，总大小：{total_kb:.1f} KB")


if __name__ == "__main__":
    main()

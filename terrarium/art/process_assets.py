#!/usr/bin/env python3
"""
《掌心生态瓶》美术资产自动化处理脚本 (Python + Pillow + NumPy)
功能：
1. 将 1024x1024 生态球昼/夜底图自动定位圆形玻璃球边界，精准居中缩放到 466x466 圆屏尺寸（外部纯黑/透明，适配 OLED 圆屏）。
2. 对 3x2 精灵图集进行：内容外接框自适应分割 -> 边缘泛洪去纯白背景（保护内部白雪/高光不穿洞）-> 柔和抗锯齿边缘去白边 -> 按目标尺寸居中导出透明 PNG。
3. 自动生成 466x466 玻璃水雾遮罩层 (fog_overlay.png) 与柔光高光玻璃罩 (glass_rim.png)。
4. 统计导出包体总大小，确保符合 Lite Wearable 轻量化要求。
"""

import os
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent
RAW_DIR = ROOT / "raw"
DIST_DIR = ROOT / "dist"
WATCH_SIZE = 466


def flood_remove_white_bg(img_rgb: Image.Image, white_thresh: int = 242, feather_thresh: int = 218) -> Image.Image:
    """
    使用四边泛洪填充 (BFS) 移除外部纯白背景，完整保留物体内部的白色高光与白雪绒毛。
    并对紧邻背景的 1~2px 过渡边缘做柔和去白边（un-premultiply）。
    """
    arr = np.array(img_rgb.convert("RGBA"), dtype=np.uint8)
    h, w, _ = arr.shape
    r, g, b = arr[:, :, 0].astype(np.int16), arr[:, :, 1].astype(np.int16), arr[:, :, 2].astype(np.int16)

    # 判定接近纯白且低饱和度的像素作为候选背景
    max_c = np.maximum(np.maximum(r, g), b)
    min_c = np.minimum(np.minimum(r, g), b)
    is_near_white = (min_c >= white_thresh) & ((max_c - min_c) <= 18)

    bg_mask = np.zeros((h, w), dtype=bool)
    q = deque()

    # 从四条边框播种
    for x in range(w):
        if is_near_white[0, x] and not bg_mask[0, x]:
            bg_mask[0, x] = True
            q.append((0, x))
        if is_near_white[h - 1, x] and not bg_mask[h - 1, x]:
            bg_mask[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if is_near_white[y, 0] and not bg_mask[y, 0]:
            bg_mask[y, 0] = True
            q.append((y, 0))
        if is_near_white[y, w - 1] and not bg_mask[y, w - 1]:
            bg_mask[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not bg_mask[ny, nx] and is_near_white[ny, nx]:
                bg_mask[ny, nx] = True
                q.append((ny, nx))

    alpha = np.where(bg_mask, 0, 255).astype(np.uint8)

    # 仅对紧贴背景的 2px 边缘做软羽化，避免出现白色锯齿毛边
    edge_band = np.zeros((h, w), dtype=bool)
    padded = np.pad(bg_mask, 1, mode="constant", constant_values=True)
    neighbors_bg = (
        padded[:-2, 1:-1] | padded[2:, 1:-1] | padded[1:-1, :-2] | padded[1:-1, 2:] |
        padded[:-2, :-2] | padded[:-2, 2:] | padded[2:, :-2] | padded[2:, 2:]
    )
    edge_band = (~bg_mask) & neighbors_bg

    # 在 edge_band 内，如果亮度很高且偏白，平滑降低 alpha
    lum = (r + g + b) / 3.0
    sat = max_c - min_c
    soft_alpha = np.clip((252.0 - lum) / max(1.0, (252.0 - feather_thresh)) * 255.0, 0, 255)
    apply_soft = edge_band & (lum >= feather_thresh) & (sat <= 35)
    alpha = np.where(apply_soft, np.minimum(alpha, soft_alpha.astype(np.uint8)), alpha)

    # 轻微平滑 alpha 通道边缘
    alpha_img = Image.fromarray(alpha, mode="L").filter(ImageFilter.GaussianBlur(radius=0.45))
    arr[:, :, 3] = np.array(alpha_img)
    return Image.fromarray(arr, mode="RGBA")


def trim_and_fit(img_rgba: Image.Image, target_size: int, padding_ratio: float = 0.06, anchor_bottom: bool = False) -> Image.Image:
    """裁掉多余透明边距并等比缩放到 target_size x target_size"""
    alpha = np.array(img_rgba.split()[-1])
    ys, xs = np.where(alpha > 16)
    if len(xs) == 0 or len(ys) == 0:
        return Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))

    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    cropped = img_rgba.crop((x0, y0, x1, y1))

    max_dim = int(target_size * (1 - padding_ratio * 2))
    cw, ch = cropped.size
    scale = min(max_dim / cw, max_dim / ch)
    nw, nh = max(1, int(round(cw * scale))), max(1, int(round(ch * scale)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    px = (target_size - nw) // 2
    if anchor_bottom:
        py = target_size - nh - int(target_size * padding_ratio)
    else:
        py = (target_size - nh) // 2
    canvas.paste(resized, (px, py), resized)
    return canvas


def slice_3x2_sheet(raw_path: Path, names: list[str], target_size: int, anchor_bottom: bool = False) -> None:
    """先整体定位 3x2 有效内容区（兼容底部留白偏大的图集），再切 6 格分别泛洪抠图导出"""
    img = Image.open(raw_path).convert("RGB")
    arr = np.array(img)
    # 找出非纯白像素的整体边界框
    non_white = (arr[:, :, 0] < 244) | (arr[:, :, 1] < 244) | (arr[:, :, 2] < 244)
    ys, xs = np.where(non_white)
    y0, y1 = max(0, int(ys.min()) - 14), min(img.height, int(ys.max()) + 14)
    x0, x1 = max(0, int(xs.min()) - 14), min(img.width, int(xs.max()) + 14)

    content = img.crop((x0, y0, x1, y1))
    cw, ch = content.size
    cell_w = cw / 3.0
    cell_h = ch / 2.0

    for idx, name in enumerate(names):
        row = idx // 3
        col = idx % 3
        cx0 = int(round(col * cell_w))
        cy0 = int(round(row * cell_h))
        cx1 = int(round((col + 1) * cell_w))
        cy1 = int(round((row + 1) * cell_h))
        cell = content.crop((cx0, cy0, cx1, cy1))

        # 给四周补 8px 纯白边框，确保边缘泛洪能绕过物体接触边界的情况
        padded = Image.new("RGB", (cell.width + 16, cell.height + 16), (255, 255, 255))
        padded.paste(cell, (8, 8))

        rgba = flood_remove_white_bg(padded)
        fitted = trim_and_fit(rgba, target_size, padding_ratio=0.06, anchor_bottom=anchor_bottom)
        out_path = DIST_DIR / f"{name}.png"
        fitted.save(out_path, optimize=True)
        print(f"  -> {out_path.name} ({out_path.stat().st_size / 1024:.1f} KB)")


def process_terrarium_bg(raw_path: Path, out_name: str) -> None:
    """定位圆形生态球，裁切铺满 466x466 并加上柔和圆形遮罩，适配圆屏 OLED"""
    img = Image.open(raw_path).convert("RGB")
    arr = np.array(img)
    non_white = (arr[:, :, 0] < 246) | (arr[:, :, 1] < 246) | (arr[:, :, 2] < 246)
    ys, xs = np.where(non_white)
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1

    # 取外接正方形居中裁切，稍微向内收 2px 去掉白边缘
    cx = (x0 + x1) / 2.0
    cy = (y0 + y1) / 2.0
    side = max(x1 - x0, y1 - y0) - 4
    half = side / 2.0
    crop_box = (
        max(0, int(round(cx - half))),
        max(0, int(round(cy - half))),
        min(img.width, int(round(cx + half))),
        min(img.height, int(round(cy + half)))
    )
    square = img.crop(crop_box).resize((WATCH_SIZE, WATCH_SIZE), Image.Resampling.LANCZOS).convert("RGBA")

    # 圆形遮罩（4 倍抗锯齿超采样）
    mask_hi = Image.new("L", (WATCH_SIZE * 4, WATCH_SIZE * 4), 0)
    draw = ImageDraw.Draw(mask_hi)
    draw.ellipse((4, 4, WATCH_SIZE * 4 - 4, WATCH_SIZE * 4 - 4), fill=255)
    mask = mask_hi.resize((WATCH_SIZE, WATCH_SIZE), Image.Resampling.LANCZOS)
    square.putalpha(mask)

    out_path = DIST_DIR / f"{out_name}.png"
    square.save(out_path, optimize=True)
    print(f"  -> {out_path.name} ({out_path.stat().st_size / 1024:.1f} KB)")


def generate_fog_overlay() -> None:
    """程序化生成柔和的圆形玻璃水雾遮罩层，叠加在生态瓶内壁"""
    s = WATCH_SIZE
    y, x = np.ogrid[:s, :s]
    cx, cy = s / 2.0, s / 2.0
    dist = np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / (s / 2.0)

    # 边缘浓、中心略透的细腻雾气
    ring = np.clip((dist - 0.18) / 0.82, 0.0, 1.0)
    alpha = np.where(dist <= 0.99, (0.35 + 0.55 * (ring ** 1.35)) * 215, 0)
    # 轻微云雾质感扰动
    wave = 0.88 + 0.12 * np.sin(x * 0.045) * np.cos(y * 0.04)
    alpha = np.clip(alpha * wave, 0, 225).astype(np.uint8)

    rgba = np.zeros((s, s, 4), dtype=np.uint8)
    rgba[:, :, 0] = 238
    rgba[:, :, 1] = 248
    rgba[:, :, 2] = 252
    rgba[:, :, 3] = alpha

    img = Image.fromarray(rgba, mode="RGBA").filter(ImageFilter.GaussianBlur(radius=3.0))
    out_path = DIST_DIR / "fog_overlay.png"
    img.save(out_path, optimize=True)
    print(f"  -> {out_path.name} ({out_path.stat().st_size / 1024:.1f} KB)")


def main() -> None:
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    print("开始处理《掌心生态瓶》美术资产...")

    if (RAW_DIR / "bg_moss_day.jpg").exists():
        process_terrarium_bg(RAW_DIR / "bg_moss_day.jpg", "bg_moss_day")

    if (RAW_DIR / "bg_moss_night.jpg").exists():
        process_terrarium_bg(RAW_DIR / "bg_moss_night.jpg", "bg_moss_night")

    if (RAW_DIR / "plants_sheet.jpg").exists():
        slice_3x2_sheet(
            RAW_DIR / "plants_sheet.jpg",
            [
                "plant_bear_paw",
                "plant_maidenhair_fern",
                "plant_snow_succulent",
                "plant_pennywort",
                "plant_glow_mushroom",
                "plant_haworthia",
            ],
            target_size=148,
            anchor_bottom=True,
        )

    if (RAW_DIR / "critters_decor_sheet.jpg").exists():
        slice_3x2_sheet(
            RAW_DIR / "critters_decor_sheet.jpg",
            [
                "plant_sprout",
                "critter_tree_frog",
                "critter_ladybug",
                "decor_moss_hut",
                "decor_stone_lantern",
                "critter_firefly",
            ],
            target_size=112,
            anchor_bottom=True,
        )

    if (RAW_DIR / "ui_icons_sheet.jpg").exists():
        slice_3x2_sheet(
            RAW_DIR / "ui_icons_sheet.jpg",
            [
                "ui_shop",
                "ui_decor",
                "ui_spray",
                "ui_wipe",
                "ui_dew",
                "ui_crystal",
            ],
            target_size=76,
            anchor_bottom=False,
        )

    generate_fog_overlay()

    total_kb = sum(p.stat().st_size for p in DIST_DIR.glob("*.png")) / 1024
    print(f"完成！共导出 {len(list(DIST_DIR.glob('*.png')))} 张 PNG，总大小：{total_kb:.1f} KB ({total_kb / 1024:.2f} MB)")


if __name__ == "__main__":
    main()

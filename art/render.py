"""Bake the small, offline 466 px watch animation from the original onsen atlas."""
from math import cos, pi, radians, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter


ROOT = Path(__file__).resolve().parents[1]
FRAMES = ROOT / "art/frames"
SIZE = 466
RESAMPLE = Image.Resampling.LANCZOS
ATLAS = Image.open(ROOT / "art/onsen-atlas.png").convert("RGB")
HALF = ATLAS.width // 2
BACKGROUND = ATLAS.crop((0, 0, HALF - 1, HALF - 1)).resize((SIZE, SIZE), RESAMPLE).convert("RGBA")
Y, X = np.ogrid[:SIZE, :SIZE]


def cutout(column, row, width):
    left, top = column * HALF, row * HALF
    pixels = np.asarray(ATLAS.crop((left + 3, top + 3, left + HALF - 2, top + HALF - 2))).astype(float)
    red, green, blue = pixels.transpose(2, 0, 1)
    spill = np.minimum(red, blue) - green
    opacity = np.clip(1 - (spill - 4) / 128, 0, 1)
    alpha = opacity[:, :, None]
    pixels = np.clip((pixels - (1 - alpha) * [251, 0, 249]) / np.maximum(alpha, 0.01), 0, 255)
    pixels[:, :, 2] = np.minimum(pixels[:, :, 2], pixels[:, :, 1] + 3)
    sprite = Image.fromarray(np.dstack([pixels, opacity * 255]).astype("uint8"))
    sprite = sprite.crop(sprite.getbbox())
    return sprite.resize((width, round(width * sprite.height / sprite.width)), RESAMPLE)


ASLEEP = cutout(1, 0, 244)
AWAKE = cutout(0, 1, 244).resize(ASLEEP.size, RESAMPLE)
ORANGE = cutout(1, 1, 73)


def curve(frame, keys):
    """Ease the character's weight between the hand-timed poses."""
    for (start, a), (end, b) in zip(keys, keys[1:]):
        if frame <= end:
            t = max(0, (frame - start) / (end - start))
            return a + (b - a) * t * t * (3 - 2 * t)
    return keys[-1][1]


def citrus_pose(frame):
    if frame < 8:  # Roll down the forehead.
        t = (frame / 8) ** 1.45
        return 214 + 99 * t, 140 + 37 * t * t, -123 * t
    if frame < 16:  # Clear the snout and accelerate into the water.
        t = (frame - 8) / 8
        return 313 + 42 * t, 177 + 26 * t + 119 * t * t, -123 - 65 * t
    if frame < 29:  # Dip below the surface, then float until the nose arrives.
        y = curve(frame, [(16, 322), (17.5, 339), (20, 315), (22.5, 323), (25, 319), (29, 320)])
        angle = curve(frame, [(16, -188), (19, -210), (24, -184), (29, -176)])
        return 355 - (frame - 16) * 0.5, y, angle
    if frame < 32:  # Attached to the nose during the upwards flick.
        t = (frame - 29) / 3
        return 348.5 - 7.5 * t, 320 - 52 * t * t, -176 + 41 * t
    if frame < 43:  # Ballistic arc back onto the animal's head.
        t = (frame - 32) / 11
        return 341 - 127 * t, 268 - 128 * t - 4 * 74 * t * (1 - t), -135 + 135 * t
    t = (frame - 43) / 5
    return 214, 140 - 6 * sin(pi * t) * (1 - t), -5 * sin(2 * pi * t) * (1 - t)


def animal(frame, nuzzle):
    awake = curve(frame, [(0, 0), (18, 0), (20, 1), (43, 1), (46, 0)])
    tilt = curve(frame, [(0, 0), (19, 0), (24, 7), (29, 21), (32, 9), (35, -7), (41, -3), (46, 0)])
    dip = curve(frame, [(0, 0), (20, 0), (24, 15), (29, 64), (32, 30), (35, -6), (40, -3), (45, 2), (48, 0)])
    sprite = Image.blend(ASLEEP, AWAKE, awake)
    # Extend the submerged chest so its cut edge stays underwater even on the flick.
    lower = sprite.crop((0, 138, sprite.width, sprite.height))
    layer = Image.new("RGBA", (SIZE, SIZE))
    layer.alpha_composite(sprite, (84, 349 - sprite.height))
    layer.paste(lower.resize((sprite.width, lower.height + 35), RESAMPLE), (84, 349 - lower.height))
    if nuzzle:
        blush = Image.new("RGBA", layer.size)
        ImageDraw.Draw(blush).ellipse((167, 210, 217, 231), fill=(232, 106, 91, round(105 * nuzzle)))
        layer.alpha_composite(blush.filter(ImageFilter.GaussianBlur(7)))
        tilt, dip = -11 * nuzzle, -4 * nuzzle
    return layer.rotate(-tilt, Image.Resampling.BICUBIC, center=(196, 345), translate=(0, round(dip)))


def surface_rings(layer, x, y, radius, opacity):
    draw = ImageDraw.Draw(layer)
    for scale, start, end in [(1, 7, 158), (0.92, 182, 270), (0.75, 28, 132)]:
        w, h = radius * scale, radius * scale * 0.18
        draw.arc((x - w, y - h, x + w, y + h), start, end,
                 fill=(222, 247, 223, round(opacity * scale)), width=2)


def render(frame, pet_pose=0):
    scene = BACKGROUND.copy()
    nuzzle = pet_pose / 5
    body = animal(frame, nuzzle)
    # Elliptical waterline with a narrow translucent band of submerged fur.
    waterline = 342 - 11 * ((X - 196) / 124) ** 2 + 1.4 * np.sin(X / 10)
    depth = Y - waterline
    visible = np.interp(depth, [-3, 0, 1.5, 6, 16], [1.0, 0.94, 0.29, 0.14, 0])

    surface = Image.new("RGBA", scene.size)
    shadow = ImageDraw.Draw(surface)
    shadow.ellipse((66, 324, 325, 370), fill=(14, 61, 51, 82))
    scene.alpha_composite(surface.filter(ImageFilter.GaussianBlur(10)))
    reflection = body.crop((65, 205, 328, 345)).transpose(Image.Transpose.FLIP_TOP_BOTTOM).resize((263, 34), RESAMPLE)
    reflection.putalpha(reflection.getchannel("A").point(lambda a: a * 0.17))
    scene.alpha_composite(reflection.filter(ImageFilter.GaussianBlur(2)), (65, 345))
    silhouette = np.asarray(body.getchannel("A"))
    body.putalpha(Image.fromarray((silhouette * visible).astype("uint8")))
    scene.alpha_composite(body)

    rings = Image.new("RGBA", scene.size)
    surface_rings(rings, 198, 334, 130, 62)
    # The far side of the surface ripple disappears behind the animal.
    rings.putalpha(Image.fromarray((np.asarray(rings.getchannel("A")) * (1 - silhouette / 255 * visible)).astype("uint8")))
    meniscus = Image.new("RGBA", scene.size, (211, 223, 174))
    meniscus.putalpha(Image.fromarray((62 * np.exp(-((depth - 1.3) / 1.0) ** 2) * silhouette / 255).astype("uint8")))
    rings.alpha_composite(meniscus)
    if 15 < frame < 31:
        t = (frame - 15) / 16
        surface_rings(rings, 352, 337, 20 + 69 * t, 200 * (1 - t))
        if t < 0.5:
            splash = ImageDraw.Draw(rings)
            for dx, travel in [(-30, 22), (-16, 37), (22, 40), (35, 24)]:
                px = 352 + dx * (0.55 + 1.4 * t)
                py = 328 - travel * sin(2 * pi * t)
                splash.ellipse((px - 1.7, py - 3, px + 1.7, py + 2),
                               fill=(218, 247, 231, round(190 * (1 - 2 * t))))
    scene.alpha_composite(rings)

    cx, cy, roll = citrus_pose(frame)
    if nuzzle:
        # Keep the orange on the same point of fur as the head tilts into the touch.
        roll = 11 * nuzzle
        angle = radians(roll)
        dx, dy = cx - 196, cy - 345
        cx = 196 + cos(angle) * dx + sin(angle) * dy
        cy = 345 - sin(angle) * dx + cos(angle) * dy + round(-4 * nuzzle)
        heart = Image.new("RGBA", (76, 76))
        ink = (255, 157, 123, round(215 * nuzzle))
        draw = ImageDraw.Draw(heart)
        draw.ellipse((4, 9, 39, 45), fill=ink)
        draw.ellipse((34, 9, 69, 45), fill=ink)
        draw.polygon(((6, 36), (67, 36), (37, 67)), fill=ink)
        width = round(10 + 11 * nuzzle)
        scene.alpha_composite(heart.resize((width, width), RESAMPLE), (319, round(186 - 20 * nuzzle)))
    fruit = ORANGE.rotate(roll, Image.Resampling.BICUBIC, expand=True)
    fruit_layer = Image.new("RGBA", scene.size)
    fruit_layer.alpha_composite(fruit, (round(cx - fruit.width / 2), round(cy - fruit.height / 2)))
    if 15 < frame < 31:
        fruit_alpha = np.asarray(fruit_layer.getchannel("A")) * np.clip(1 - (Y - 335) / 7, 0, 1)
        fruit_layer.putalpha(Image.fromarray(fruit_alpha.astype("uint8")))
    scene.alpha_composite(fruit_layer)
    return scene.convert("RGB")


if __name__ == "__main__":
    FRAMES.mkdir(parents=True, exist_ok=True)
    assert render(0).tobytes() == render(48).tobytes(), "The orange must settle back into its idle pose."
    assert citrus_pose(17)[1] > citrus_pose(0)[1] + 180
    for frame_number in range(49):
        render(frame_number).save(FRAMES / f"f{frame_number:02}.jpg", quality=85, optimize=True, subsampling=0)
    for pose in range(1, 6):
        render(0, pet_pose=pose).save(FRAMES / f"p{pose:02}.jpg", quality=85, optimize=True, subsampling=0)

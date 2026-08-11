#!/usr/bin/env python3
"""
LUMEN ACHE — plate IV, in motion.

Renders a 1080x1920 / 30fps / 12s silent clip: an accumulated field of
out-of-focus warm orbs over a plum ground, carried on a photochemical
substrate (halation, grain, vignette), annotated with four utterances.

Silent by design — the official audio is laid over it at upload.
"""

import math
import os
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

import imageio_ffmpeg

# ─── plate specification ──────────────────────────────────────────────────
W, H = 1080, 1920
FPS = 30
DURATION = 12.0
NFRAMES = int(FPS * DURATION)

BW, BH = W // 2, H // 2          # field is accumulated at half scale, then risen
FONTS = "/mnt/skills/examples/canvas-design/canvas-fonts"
OUT = os.path.dirname(os.path.abspath(__file__))

# ─── palette — four hues, bounded (§III) ──────────────────────────────────
PLUM = np.array([0.078, 0.043, 0.059])   # the unlit portion of the field
EMBER = np.array([1.000, 0.596, 0.259])
ROSEGOLD = np.array([0.949, 0.639, 0.549])
HONEY = np.array([1.000, 0.780, 0.478])
COLDWELL = np.array([0.184, 0.239, 0.286])  # teal, only in the deepest wells
CREAM = (247, 236, 224)                     # reserved for language alone

rng = np.random.default_rng(1121)


def smoothstep(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


# ─── the ground ───────────────────────────────────────────────────────────
def build_ground():
    yy = np.linspace(0.0, 1.0, BH)[:, None]
    xx = np.linspace(0.0, 1.0, BW)[None, :]

    # off-axis warmth, weighted low and left — the eye enters at the base
    r = np.sqrt(((xx - 0.41) * 1.00) ** 2 + ((yy - 0.63) * 0.66) ** 2)
    glow = np.clip(1.0 - r / 0.92, 0.0, 1.0) ** 2.3

    # a second, colder well in the upper right gives the warmth something
    # to push against
    r2 = np.sqrt(((xx - 0.86) * 1.00) ** 2 + ((yy - 0.14) * 0.70) ** 2)
    cold = np.clip(1.0 - r2 / 0.62, 0.0, 1.0) ** 2.0

    ground = np.empty((BH, BW, 3), dtype=np.float32)
    warm_target = PLUM + (EMBER - PLUM) * 0.30
    for c in range(3):
        ground[:, :, c] = (
            PLUM[c]
            + (warm_target[c] - PLUM[c]) * glow
            + (COLDWELL[c] - PLUM[c]) * cold * 0.42
        )
    return ground


# ─── circles of confusion (§II) ───────────────────────────────────────────
def soft_disc(radius):
    """A photographic bokeh disc: smooth falloff plus the faint bright rim
    a real lens leaves at the edge of an out-of-focus highlight."""
    r = int(round(radius))
    size = 2 * r + 1
    ax = np.arange(size, dtype=np.float32) - r
    d = np.sqrt(ax[:, None] ** 2 + ax[None, :] ** 2) / max(radius, 1.0)

    body = np.clip(1.0 - d * d, 0.0, 1.0) ** 1.55
    rim = np.exp(-((d - 0.87) ** 2) / (2 * 0.075 ** 2)) * 0.38
    rim *= (d <= 1.06)

    k = body + rim
    k *= (d <= 1.06)
    peak = k.max()
    return (k / peak).astype(np.float32) if peak > 0 else k


def build_orbs(n=46):
    """Forty-odd orbs in patient superposition become weather. A single orb
    is a mistake."""
    orbs = []
    for i in range(n):
        # scale disparity: the largest sit nearest and dimmest, the smallest
        # burn hardest and hang farthest back
        u = rng.random() ** 1.7
        radius = 15.0 + u * 122.0
        near = radius / 137.0

        hue = rng.random()
        if hue < 0.46:
            col = EMBER
        elif hue < 0.78:
            col = HONEY
        else:
            col = ROSEGOLD
        col = col * (0.86 + 0.28 * rng.random())

        orbs.append(
            dict(
                kern=soft_disc(radius),
                r=int(round(radius)),
                col=col.astype(np.float32),
                x=rng.uniform(-0.10, 1.10) * BW,
                y0=rng.uniform(-0.20, 1.35) * BH,
                # nothing accelerates: drift at the pace of smoke in still air
                rise=rng.uniform(5.0, 21.0) * (0.45 + 0.55 * near),
                sway_a=rng.uniform(4.0, 26.0),
                sway_w=rng.uniform(0.09, 0.31),
                sway_p=rng.uniform(0.0, math.tau),
                gain=(0.90 - 0.56 * near) * rng.uniform(0.55, 1.0),
                pulse_w=rng.uniform(0.10, 0.34),
                pulse_p=rng.uniform(0.0, math.tau),
            )
        )
    # dimmest and largest first, so the small hard highlights sit on top
    orbs.sort(key=lambda o: -o["r"])
    return orbs


def accumulate(field, orbs, t):
    span = BH * 1.75
    for o in orbs:
        r = o["r"]
        y = (o["y0"] - o["rise"] * t) % span - BH * 0.30
        x = o["x"] + o["sway_a"] * math.sin(o["sway_w"] * t + o["sway_p"])

        cx, cy = int(round(x)), int(round(y))
        x0, x1 = cx - r, cx + r + 1
        y0, y1 = cy - r, cy + r + 1
        if x1 <= 0 or y1 <= 0 or x0 >= BW or y0 >= BH:
            continue

        kx0, ky0 = max(0, -x0), max(0, -y0)
        kx1, ky1 = (2 * r + 1) - max(0, x1 - BW), (2 * r + 1) - max(0, y1 - BH)
        sub = o["kern"][ky0:ky1, kx0:kx1]

        amp = o["gain"] * (0.78 + 0.22 * math.sin(o["pulse_w"] * t + o["pulse_p"]))
        patch = field[max(0, y0):min(BH, y1), max(0, x0):min(BW, x1)]
        patch += sub[:, :, None] * (o["col"] * amp)


# ─── the substrate (§III) ─────────────────────────────────────────────────
def build_vignette():
    yy = np.linspace(-1.0, 1.0, H)[:, None]
    xx = np.linspace(-1.0, 1.0, W)[None, :]
    d = np.sqrt((xx * 0.86) ** 2 + (yy * 0.94) ** 2)
    v = 1.0 - 0.58 * smoothstep((d - 0.42) / 0.86)
    return v.astype(np.float32)[:, :, None]


def build_grain_bank(count=14, sigma=1.0):
    return [rng.normal(0.0, sigma, (H, W)).astype(np.float32) for _ in range(count)]


# ─── language (§V) ────────────────────────────────────────────────────────
UTTERANCES = [
    dict(text="it was never the grand gesture", size=66, track=3.0,
         t_in=0.45, t_hold=3.15, t_out=3.85),
    dict(text="it was the way he found her", size=66, track=3.0,
         t_in=4.05, t_hold=6.55, t_out=7.20),
    dict(text="in every crowded room", size=66, track=3.0,
         t_in=7.40, t_hold=9.40, t_out=10.00),
    dict(text="all i want is you", size=118, track=5.0,
         t_in=10.20, t_hold=12.00, t_out=12.00),
]

# every utterance sets on a single line inside this measure, which clears the
# interface rail on the right edge — nothing is clipped, nothing is crowded
MEASURE = 780

serif = {}


def font(size, italic=False):
    key = (size, italic)
    if key not in serif:
        name = "InstrumentSerif-Italic.ttf" if italic else "InstrumentSerif-Regular.ttf"
        serif[key] = ImageFont.truetype(os.path.join(FONTS, name), size)
    return serif[key]


def tracked_rows(draw, text, fnt, track, max_w):
    """Wrap to rows, measuring with tracking included. Nothing is clipped;
    margins are honoured absolutely."""
    def width(s):
        if not s:
            return 0.0
        return sum(draw.textlength(ch, font=fnt) for ch in s) + track * (len(s) - 1)

    words, rows, cur = text.split(), [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if width(trial) <= max_w or not cur:
            cur = trial
        else:
            rows.append(cur)
            cur = w
    if cur:
        rows.append(cur)
    return [(r, width(r)) for r in rows]


def draw_tracked(draw, rows, fnt, track, cy, line_h):
    top = cy - (len(rows) - 1) * line_h / 2.0
    for i, (row, w) in enumerate(rows):
        x = (W - w) / 2.0
        y = top + i * line_h
        for ch in row:
            draw.text((x, y), ch, font=fnt, fill=255, anchor="lm")
            x += draw.textlength(ch, font=fnt) + track


def language_layer(t):
    """One utterance at a time. Never stacked, never competing."""
    live = None
    for u in UTTERANCES:
        fade = smoothstep((t - u["t_in"]) / 0.75)
        out = 1.0 - smoothstep((t - u["t_hold"]) / max(u["t_out"] - u["t_hold"], 1e-6))
        a = float(min(fade, out if u["t_out"] > u["t_hold"] else 1.0))
        if a > 0.004:
            live = (u, a)
            break
    if live is None:
        return None

    u, a = live
    mask = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(mask)
    fnt = font(u["size"], italic=(u is UTTERANCES[-1]))

    rows = tracked_rows(d, u["text"], fnt, u["track"], max_w=MEASURE)
    # change happens on the exhale — the line settles upward as it arrives
    cy = H * 0.450 + (1.0 - a) * 16.0
    draw_tracked(d, rows, fnt, u["track"], cy, line_h=u["size"] * 1.34)
    return mask, a


def marker_layer():
    """The apparatus of taxonomy, applied to the least taxonomizable thing
    there is. Held in the upper-left, clear of every interface overlay."""
    mask = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(mask)
    mono = ImageFont.truetype(os.path.join(FONTS, "GeistMono-Regular.ttf"), 21)

    x, y = 96, 206
    for label, alpha, dy in (("PL. IV", 150, 0), ("FIELD STUDY / ATTENTION, WARM", 96, 46)):
        cx = float(x)
        for ch in label:
            d.text((cx, y + dy), ch, font=mono, fill=alpha, anchor="lm")
            cx += d.textlength(ch, font=mono) + 4.2
    d.line([(x, y + 24), (x + 132, y + 24)], fill=70, width=1)
    return mask


# ─── plate assembly ───────────────────────────────────────────────────────
def main():
    ground = build_ground()
    orbs = build_orbs()
    vignette = build_vignette()
    grain_bank = build_grain_bank()
    marker = marker_layer()

    cream_solid = Image.new("RGB", (W, H), CREAM)
    halo_solid = Image.new("RGB", (W, H), (255, 176, 112))

    ff = imageio_ffmpeg.get_ffmpeg_exe()
    mp4 = os.path.join(OUT, "all-i-want-is-you_lumen-ache_1080x1920.mp4")
    proc = subprocess.Popen(
        [ff, "-y", "-loglevel", "error",
         "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
         "-i", "-", "-an",
         "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "20",
         "-x264-params", "aq-mode=3:aq-strength=0.9",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", mp4],
        stdin=subprocess.PIPE,
    )

    poster = None
    for i in range(NFRAMES):
        t = i / FPS

        field = ground.copy()
        accumulate(field, orbs, t)

        half = Image.fromarray(
            (np.clip(field, 0.0, 1.0) * 255.0).astype(np.uint8), "RGB"
        )

        # halation — emulsion failing to contain what struck it
        bright = half.point(lambda v: max(0, int((v - 150) * 2.05)))
        half = Image.blend(
            half,
            Image.blend(half, bright.filter(ImageFilter.GaussianBlur(30)), 0.5),
            0.44,
        )

        # a slow lean inward: the sense of approaching without arriving
        z = 1.0 + 0.062 * smoothstep(t / DURATION)
        zw, zh = int(round(W * z)), int(round(H * z))
        im = half.resize((zw, zh), Image.LANCZOS)
        im = im.crop(((zw - W) // 2, (zh - H) // 2,
                      (zw - W) // 2 + W, (zh - H) // 2 + H))

        a = np.asarray(im, dtype=np.float32) / 255.0
        a *= vignette

        # grain, strongest through the mid-tones, as silver halide behaves
        luma = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
        g = grain_bank[i % len(grain_bank)]
        g = np.roll(g, (i * 137) % H, axis=0)
        a += (g * (0.019 * (0.34 + 0.66 * (1.0 - np.abs(2.0 * luma - 1.0)))))[:, :, None]

        # filmic close: gentle contrast, blacks lifted toward plum
        a = (a - 0.5) * 1.055 + 0.5
        a = a * 0.962 + PLUM.astype(np.float32) * 0.038
        frame = Image.fromarray((np.clip(a, 0.0, 1.0) * 255.0).astype(np.uint8), "RGB")

        # language, the brightest thing in frame
        lang = language_layer(t)
        if lang is not None:
            mask, alpha = lang
            halo = mask.filter(ImageFilter.GaussianBlur(19))
            frame.paste(halo_solid, (0, 0),
                        halo.point(lambda v: int(v * alpha * 0.42)))
            frame.paste(cream_solid, (0, 0),
                        mask.point(lambda v: int(v * alpha)))

        frame.paste(cream_solid, (0, 0), marker)

        proc.stdin.write(frame.tobytes())
        if i == int(11.4 * FPS):
            poster = frame.copy()
        if i % 60 == 0:
            print(f"  frame {i:3d}/{NFRAMES}  t={t:5.2f}s", flush=True)

    proc.stdin.close()
    proc.wait()

    if poster is not None:
        poster.save(os.path.join(OUT, "lumen-ache_plate-iv.png"), optimize=True)

    print(f"\nplate complete → {mp4}")


if __name__ == "__main__":
    main()

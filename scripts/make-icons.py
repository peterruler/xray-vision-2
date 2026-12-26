#!/usr/bin/env python3
"""
Erzeugt alle App-Icon-Assets programmatisch (Pillow) — kein externes Bildmodell nötig.

Motiv: stilisierter Röntgen-Schädel (Frontalansicht) mit Neon-Glow,
Scan-Ring und dezenten Scanlines auf dunkel-navy Verlauf — passend zum
"XRay Vision"-Look der App.

Erzeugte Assets (in assets/):
  icon.png                          1024×1024  (iOS/Allgemein)
  favicon.png                        192×192  (Web)
  android-icon-foreground.png      1024×1024  (transparent, Glyphe zentriert;
                                               dient auch als Splash-Logo im
                                               expo-splash-screen-Plugin)
  android-icon-background.png      1024×1024  (Verlauf)
  android-icon-monochrome.png      1024×1024  (Weiße Silhouette, Android 13+)

Alle Male werden mit 2× Supersampling gezeichnet und danach runterskaliert
(weiche Kanten). Bedarf: Python 3 + Pillow. Aufruf: python3 scripts/make-icons.py
"""
import math
import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

SS = 2  # Supersampling-Faktor

# Farbwelt (passend zu src/theme.ts)
BG_TOP = (11, 22, 38)       # #0b1626
BG_BOTTOM = (5, 8, 15)      # #05080f
GLYPH = (223, 249, 255)     # #dff9ff  (Knochen-Weiß mit Cyan-Stich)
GLYPH_EDGE = (103, 232, 249)  # #67e8f9 (Cyan-Kontur)
GLOW = (34, 211, 238)      # #22d3ee
DARK = (7, 16, 24)          # Augenhöhlen etc.
SCANLINE = (125, 211, 252)


def vgradient(size, top, bottom):
    w, h = size
    grad = Image.linear_gradient("L").resize((w, h))
    img_top = Image.new("RGB", (w, h), top)
    img_bottom = Image.new("RGB", (w, h), bottom)
    return Image.composite(img_top, img_bottom, grad)


def glyph_layer(size: int) -> Image.Image:
    """Stilisierter Schädel (Frontal) + Halswirbelsäule als RGBA-Ebene."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c = size // 2
    edge = max(2, size // 256)

    # ---- Schädelkalotte: hoch und schmal (Schädel, nicht "Brötchen")
    d.ellipse(
        [c - 0.27 * size, 0.10 * size, c + 0.27 * size, 0.70 * size],
        fill=GLYPH,
        outline=GLYPH_EDGE,
        width=edge,
    )
    # ---- Kiefer: überlappt die Kalotte (kein Schweben)
    d.rounded_rectangle(
        [c - 0.20 * size, 0.58 * size, c + 0.20 * size, 0.80 * size],
        radius=0.09 * size,
        fill=GLYPH,
        outline=GLYPH_EDGE,
        width=edge,
    )

    # ---- Augenhöhlen: kleiner, höher, mandelförmig angedeutet
    socket_r = 0.085 * size
    for dx in (-0.115 * size, 0.115 * size):
        d.ellipse(
            [c + dx - socket_r, 0.36 * size - socket_r,
             c + dx + socket_r, 0.36 * size + socket_r],
            fill=DARK,
        )
    # ---- Nasenöffnung (schmales Dreieck)
    d.polygon(
        [(c, 0.46 * size), (c - 0.035 * size, 0.545 * size),
         (c + 0.035 * size, 0.545 * size)],
        fill=DARK,
    )
    # ---- Zahnfügen (4 senkrechte Linien im Kiefer)
    for dx in (-0.105 * size, -0.035 * size, 0.035 * size, 0.105 * size):
        d.line(
            [(c + dx, 0.66 * size), (c + dx, 0.76 * size)],
            fill=DARK,
            width=max(2, size // 160),
        )

    # ---- Nacken + Halswirbelsäule (angeschlossen an den Kiefer)
    d.rounded_rectangle(
        [c - 0.075 * size, 0.78 * size, c + 0.075 * size, 0.845 * size],
        radius=0.03 * size,
        fill=GLYPH,
        outline=GLYPH_EDGE,
        width=edge,
    )
    for w, y in [(0.17, 0.845), (0.145, 0.895), (0.12, 0.94)]:
        d.rounded_rectangle(
            [c - w * size / 2, y * size, c + w * size / 2, (y + 0.04) * size],
            radius=0.018 * size,
            fill=GLYPH,
            outline=GLYPH_EDGE,
            width=edge,
        )
    return img


def glow_for(glyph: Image.Image, size: int) -> Image.Image:
    """Weicher Cyan-Glow aus der Alpha-Silhouette der Glyphe."""
    alpha = glyph.split()[3].filter(ImageFilter.GaussianBlur(size * 0.045))
    glow = Image.new("RGBA", glyph.size, GLOW + (0,))
    glow.putalpha(alpha.point(lambda a: int(a * 0.85)))
    return glow


def scanlines(img: Image.Image, size: int) -> None:
    """Feine horizontale Scanlines über die ganze Fläche (in-place)."""
    d = ImageDraw.Draw(img, "RGBA")
    step = max(8, size // 42)
    for y in range(0, size, step):
        d.line([(0, y), (size, y)], fill=SCANLINE + (14,), width=1)


def ring(img: Image.Image, size: int) -> None:
    """Scan-Ring mit 4 kardinalen Ticks um das Motiv."""
    d = ImageDraw.Draw(img, "RGBA")
    c = size // 2
    r = 0.45 * size
    d.ellipse(
        [c - r, c - r * 0.99, c + r, c + r * 0.99],
        outline=GLOW + (110,),
        width=max(2, size // 170),
    )
    for deg in (0, 90, 180, 270):
        rad = math.radians(deg)
        x0 = c + math.cos(rad) * (r - size * 0.025)
        y0 = c + math.sin(rad) * (r - size * 0.025) * 0.99
        x1 = c + math.cos(rad) * (r + size * 0.025)
        y1 = c + math.sin(rad) * (r + size * 0.025) * 0.99
        d.line([(x0, y0), (x1, y1)], fill=GLOW + (170,), width=max(2, size // 256))


def compose_icon(size: int) -> Image.Image:
    big = size * SS
    bg = vgradient((big, big), BG_TOP, BG_BOTTOM)

    # Glyphe leicht verkleinern, damit sie mit Margin im Scan-Ring liegt
    glyph_full = glyph_layer(big)
    glyph = glyph_full.resize((int(big * 0.8), int(big * 0.8)), Image.LANCZOS)
    ox = (big - glyph.width) // 2
    oy = (big - glyph.height) // 2
    glow = glow_for(glyph, big)

    icon = bg.convert("RGBA")
    icon.alpha_composite(glow, (ox, oy))
    icon.alpha_composite(glyph, (ox, oy))
    scanlines(icon, big)
    ring(icon, big)
    return icon.resize((size, size), Image.LANCZOS)


def main() -> None:
    os.makedirs(ASSETS, exist_ok=True)

    # Haupt-Icon + Favicon
    icon = compose_icon(1024)
    icon.save(os.path.join(ASSETS, "icon.png"))
    icon.resize((192, 192), Image.LANCZOS).save(
        os.path.join(ASSETS, "favicon.png")
    )

    # Adaptive Foreground: Glyphe zentriert auf Transparent
    big = 1024 * SS
    glyph = glyph_layer(big)
    fg = Image.new("RGBA", (big, big), (0, 0, 0, 0))
    glyph_small = glyph.resize((int(big * 0.62), int(big * 0.62)), Image.LANCZOS)
    fg.paste(
        glyph_small,
        ((big - glyph_small.width) // 2, (big - glyph_small.height) // 2),
        glyph_small,
    )
    fg.resize((1024, 1024), Image.LANCZOS).save(
        os.path.join(ASSETS, "android-icon-foreground.png")
    )

    # Themed Icon (Monochrom): weiße Silhouette
    mono = Image.new("RGBA", fg.size, (0, 0, 0, 0))
    white = Image.new("RGBA", fg.size, (255, 255, 255, 255))
    mono.paste(white, (0, 0), fg.split()[3])
    mono.resize((1024, 1024), Image.LANCZOS).save(
        os.path.join(ASSETS, "android-icon-monochrome.png")
    )

    # Adaptive Background: Verlauf
    vgradient((1024, 1024), BG_TOP, BG_BOTTOM).save(
        os.path.join(ASSETS, "android-icon-background.png")
    )

    print("Assets erzeugt:")
    for name in (
        "icon.png",
        "favicon.png",
        "android-icon-foreground.png",
        "android-icon-background.png",
        "android-icon-monochrome.png",
    ):
        path = os.path.join(ASSETS, name)
        print(f"  {name} ({os.path.getsize(path) // 1024} KB)")


if __name__ == "__main__":
    main()

"""Genera los íconos y splash de la app Manual CIE-11 con la identidad 'Taller de luz'.
Usa Pillow con supermuestreo 4x para bordes limpios sin dependencias externas.
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
ASSETS.mkdir(parents=True, exist_ok=True)

BG = (250, 247, 242, 255)         # #FAF7F2
COBALTO = (36, 80, 138, 255)      # #24508A
SAND = (235, 211, 174, 255)       # #EBD3AE
SKY = (188, 216, 234, 255)        # #BCD8EA
SKY_LIGHT = (227, 239, 246, 255)  # #E3EFF6
SUN = (242, 184, 75, 255)         # #F2B84B
SUN_SOFT = (242, 184, 75, 135)
INK = (27, 36, 48, 255)           # #1B2430
TRANSPARENT = (0, 0, 0, 0)


def draw_composition(size: int, margin_ratio: float = 0.0, background=BG) -> Image.Image:
    ss = 4
    W = size * ss
    img = Image.new("RGBA", (W, W), background)
    layer = Image.new("RGBA", (W, W), TRANSPARENT)
    d = ImageDraw.Draw(layer)

    pad = W * margin_ratio
    S = W - 2 * pad

    def p(x, y):
        return (pad + (x / 100.0) * S, pad + (y / 100.0) * S)

    # Fondo suave interior si es transparente (ej. adaptive foreground)
    if background == TRANSPARENT:
        d.polygon([p(0, 100), p(0, 34), p(46, 10), p(66, 100)], fill=COBALTO)
    else:
        d.polygon([p(0, 100), p(0, 34), p(46, 10), p(66, 100)], fill=COBALTO)

    # Plano cálido arena
    d.polygon([p(46, 10), p(100, 26), p(100, 100), p(66, 100)], fill=SAND)
    # Prisma cielo
    d.polygon([p(22, 100), p(66, 100), p(54, 56)], fill=SKY)
    # Faceta solar translúcida
    d.polygon([p(0, 34), p(46, 10), p(36, 60)], fill=SUN_SOFT)
    # Sol
    cx, cy = p(76, 30)
    r = (9.5 / 100.0) * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SUN)

    # Arco surrealista abierto al cielo (borde continuo sin escalón)
    sw = S * 0.015
    ax0, ay0 = p(65, 50)
    ax1, ay1 = p(85, 70)
    mid_y = (ay0 + ay1) / 2
    _, bottom_y = p(0, 82)
    d.pieslice([ax0 - sw, ay0 - sw, ax1 + sw, ay1 + sw], 180, 360, fill=INK)
    d.rectangle([ax0 - sw, mid_y, ax1 + sw, bottom_y + sw], fill=INK)
    d.pieslice([ax0 + sw * 0.1, ay0 + sw * 0.1, ax1 - sw * 0.1, ay1 - sw * 0.1], 180, 360, fill=SKY_LIGHT)
    d.rectangle([ax0 + sw * 0.1, mid_y, ax1 - sw * 0.1, bottom_y - sw * 0.1], fill=SKY_LIGHT)

    # Escalera de 3 peldaños sutiles
    for rx, ry in [(48, 76), (54, 71), (60, 66)]:
        x0, y0 = p(rx, ry)
        x1, y1 = p(rx + 10, ry + 5)
        d.rectangle([x0, y0, x1, y1], fill=BG, outline=INK, width=max(1, int(S * 0.012)))

    out = Image.alpha_composite(img, layer)
    return out.resize((size, size), Image.Resampling.LANCZOS)


def draw_monochrome(size: int) -> Image.Image:
    ss = 4
    W = size * ss
    img = Image.new("RGBA", (W, W), TRANSPARENT)
    d = ImageDraw.Draw(img)
    pad = W * 0.22
    S = W - 2 * pad

    def p(x, y):
        return (pad + (x / 100.0) * S, pad + (y / 100.0) * S)

    white = (255, 255, 255, 255)
    # Silueta geométrica reconocible del portal facetado (faceta y arco separados)
    d.polygon([p(8, 92), p(8, 36), p(47, 14), p(58, 92)], fill=white)
    cx, cy = p(76, 30)
    r = (9 / 100.0) * S
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=white)
    ax0, ay0 = p(65, 52)
    ax1, ay1 = p(87, 74)
    _, bottom_y = p(0, 92)
    d.pieslice([ax0, ay0, ax1, ay1], 180, 360, fill=white)
    d.rectangle([ax0, (ay0 + ay1) / 2, ax1, bottom_y], fill=white)
    return img.resize((size, size), Image.Resampling.LANCZOS)


def draw_background(size: int) -> Image.Image:
    ss = 2
    W = size * ss
    img = Image.new("RGBA", (W, W), BG)
    d = ImageDraw.Draw(img)
    d.polygon([(0, W), (0, int(W * 0.48)), (int(W * 0.6), 0), (W, 0), (W, W)], fill=(241, 236, 227, 255))
    return img.resize((size, size), Image.Resampling.LANCZOS)


def main():
    icon = draw_composition(1024, margin_ratio=0.0, background=BG)
    icon.save(ASSETS / "icon.png")

    fg = draw_composition(1024, margin_ratio=0.18, background=TRANSPARENT)
    # Recorta el contenido dentro de un círculo suave o deja cuadrado redondeado limpio
    mask = Image.new("L", (1024, 1024), 0)
    md = ImageDraw.Draw(mask)
    md.rounded_rectangle([184, 184, 840, 840], radius=140, fill=255)
    fg_masked = Image.new("RGBA", (1024, 1024), TRANSPARENT)
    fg_masked.paste(fg, (0, 0), mask)
    fg_masked.save(ASSETS / "android-icon-foreground.png")

    bg = draw_background(1024)
    bg.save(ASSETS / "android-icon-background.png")

    mono = draw_monochrome(1024)
    mono.save(ASSETS / "android-icon-monochrome.png")

    splash = draw_composition(1024, margin_ratio=0.22, background=TRANSPARENT)
    splash_mask = Image.new("L", (1024, 1024), 0)
    smd = ImageDraw.Draw(splash_mask)
    smd.rounded_rectangle([225, 225, 799, 799], radius=132, fill=255)
    splash_out = Image.new("RGBA", (1024, 1024), TRANSPARENT)
    splash_out.paste(splash, (0, 0), splash_mask)
    splash_out.save(ASSETS / "splash-icon.png")

    fav = draw_composition(48, margin_ratio=0.0, background=BG)
    fav.save(ASSETS / "favicon.png")
    print("Iconos generados en", ASSETS)


if __name__ == "__main__":
    main()

"""Genera todas las variantes del ícono y splash de Manual CIE-11 a partir de la
ilustración «Portal de luz» diseñada y exportada desde Canva (DAHelTRmHGI / MAHelcGs3JY).

Variantes generadas:
- assets/icon.png (1024x1024, fondo marfil #FAF7F2, emblema centrado)
- assets/android-icon-foreground.png (1024x1024 RGBA, dentro de zona segura 66/108 dp)
- assets/android-icon-background.png (1024x1024 RGB, marfil #FAF7F2)
- assets/android-icon-monochrome.png (1024x1024 RGBA, silueta monocroma «Portal de luz»)
- assets/splash-icon.png (1024x1024 RGBA, emblema centrado sin fondo)
- assets/favicon.png (48x48)
- scripts/pwa/icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
PWA_DIR = ROOT / "scripts" / "pwa"
CUTOUT_PATH = PWA_DIR / "canva-portal-cutout.png"

BG_RGBA = (250, 247, 242, 255)  # #FAF7F2
BG_RGB = (250, 247, 242)
TRANSPARENT = (0, 0, 0, 0)


def load_trimmed_cutout() -> Image.Image:
    src = Image.open(CUTOUT_PATH).convert("RGBA")
    bbox = src.getbbox()
    if not bbox:
        raise RuntimeError(f"Imagen vacía en {CUTOUT_PATH}")
    return src.crop(bbox)


def place_centered(cutout: Image.Image, canvas_size: int, max_dim: int, background) -> Image.Image:
    cw, ch = cutout.size
    scale = max_dim / float(max(cw, ch))
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = cutout.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (canvas_size, canvas_size), background)
    ox = (canvas_size - nw) // 2
    oy = (canvas_size - nh) // 2
    canvas.alpha_composite(resized, (ox, oy))
    return canvas


def draw_monochrome(size: int = 1024) -> Image.Image:
    """Silueta geométrica limpia de «Portal de luz» para Android 13+ Themed Icons."""
    ss = 4
    W = size * ss
    img = Image.new("RGBA", (W, W), TRANSPARENT)
    d = ImageDraw.Draw(img)

    # Misma zona segura que android-icon-foreground (alto ~54.7% del lienzo)
    pad = W * 0.225
    S = W - 2 * pad

    def p(x: float, y: float):
        return (pad + (x / 100.0) * S, pad + (y / 100.0) * S)

    white = (255, 255, 255, 255)

    # Prisma arquitectónico exterior
    d.polygon(
        [
            p(16, 22),
            p(38, 13),
            p(62, 13),
            p(84, 22),
            p(84, 78),
            p(90, 88),
            p(72, 97),
            p(28, 97),
            p(10, 88),
            p(16, 78),
        ],
        fill=white,
    )

    # Recorte negativo del arco interior + corona alrededor del sol
    cx, cy = p(50, 18)
    r_sun = (13.2 / 100.0) * S
    r_gap = (16.2 / 100.0) * S
    d.ellipse([cx - r_gap, cy - r_gap, cx + r_gap, cy + r_gap], fill=TRANSPARENT)
    d.ellipse([cx - r_sun, cy - r_sun, cx + r_sun, cy + r_sun], fill=white)

    # Arco central en espacio negativo
    ax0, ay0 = p(36, 35)
    ax1, ay1 = p(64, 63)
    _, arch_bottom = p(50, 85)
    d.pieslice([ax0, ay0, ax1, ay1], 180, 360, fill=TRANSPARENT)
    d.rectangle([ax0, (ay0 + ay1) / 2, ax1, arch_bottom], fill=TRANSPARENT)

    # Tres peldaños flotantes dentro del arco
    for y_top, half_w in [(68, 7.0), (74, 9.2), (80, 11.4)]:
        x0, y0 = p(50 - half_w, y_top)
        x1, y1 = p(50 + half_w, y_top + 3.4)
        d.rectangle([x0, y0, x1, y1], fill=white)

    return img.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    PWA_DIR.mkdir(parents=True, exist_ok=True)

    cutout = load_trimmed_cutout()

    # 1) Ícono principal (iOS / tienda / general): 1024x1024 sobre #FAF7F2 (72% alto)
    icon_1024 = place_centered(cutout, 1024, max_dim=736, background=BG_RGBA).convert("RGB")
    icon_1024.save(ASSETS / "icon.png", optimize=True)

    # 2) Android Adaptive Icon (zona segura circular 66/108 dp -> máx ~560 px en lienzo 1024)
    fg_1024 = place_centered(cutout, 1024, max_dim=560, background=TRANSPARENT)
    fg_1024.save(ASSETS / "android-icon-foreground.png", optimize=True)

    bg_1024 = Image.new("RGB", (1024, 1024), BG_RGB)
    bg_1024.save(ASSETS / "android-icon-background.png", optimize=True)

    mono_1024 = draw_monochrome(1024)
    mono_1024.save(ASSETS / "android-icon-monochrome.png", optimize=True)

    # 3) Splash icon (centrado transparente sobre splash #FAF7F2)
    splash_1024 = place_centered(cutout, 1024, max_dim=620, background=TRANSPARENT)
    splash_1024.save(ASSETS / "splash-icon.png", optimize=True)

    # 4) Favicon web
    fav_48 = place_centered(cutout, 256, max_dim=212, background=BG_RGBA).resize(
        (48, 48), Image.Resampling.LANCZOS
    )
    fav_48.save(ASSETS / "favicon.png", optimize=True)

    # 5) Iconos PWA (any + maskable 80% safe zone + apple-touch-icon)
    icon_1024.resize((192, 192), Image.Resampling.LANCZOS).save(
        PWA_DIR / "icon-192.png", optimize=True
    )
    icon_1024.resize((512, 512), Image.Resampling.LANCZOS).save(
        PWA_DIR / "icon-512.png", optimize=True
    )
    icon_1024.resize((180, 180), Image.Resampling.LANCZOS).save(
        PWA_DIR / "apple-touch-icon.png", optimize=True
    )
    maskable_512 = place_centered(cutout, 512, max_dim=310, background=BG_RGBA).convert("RGB")
    maskable_512.save(PWA_DIR / "icon-maskable-512.png", optimize=True)

    print("Variantes «Portal de luz» generadas en assets/ y scripts/pwa/")


if __name__ == "__main__":
    main()

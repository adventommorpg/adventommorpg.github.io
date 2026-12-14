"""Copy and shrink the images, clip and fonts the site uses from the Advento workspace.

The site never points at files outside its own folder: GitHub Pages only serves this repository.
Run it again whenever a source concept changes:

    python tools/prepare_assets.py

Sources live in the sibling folders of the workspace (advento-gdd, advento-client). Output goes to
assets/ next to index.html and is versioned with the site.
"""

import shutil
import subprocess
from pathlib import Path

from PIL import Image

SITE = Path(__file__).resolve().parent.parent
WORKSPACE = SITE.parent
GDD = WORKSPACE / "advento-gdd"
DONS_SRC = GDD / "assets" / "guidelines" / "1 personagem"
WORLD_SRC = GDD / "assets" / "world" / "concepts"
CLIP_SRC = GDD / "devlog" / "reels" / "publicar" / "04-passeio-primordia" / "carrossel" / "01-passeio.mp4"
FONTS_SRC = WORKSPACE / "advento-client" / "advento-online" / "theme" / "fonts"
LOGO_SRC = GDD / "assets" / "brand" / "advento-wordmark-champagne.png"

OUT = SITE / "assets"

DONS = {
    "servo": ("servo-m-frente-r3.png", "servo-f-frente-r4.png"),
    "guarda": ("guarda-m-frente-r2.png", "guarda-f-frente-r2.png"),
    "clerigo": ("clerigo-m-frente-r5.png", "clerigo-f-frente-r2.png"),
    "arqueiro": ("arqueiro-m-frente-r2.png", "arqueiro-f-frente-v2.png"),
    "aprendiz": ("aprendiz-m-frente-r2.png", "aprendiz-f-frente-v2.png"),
    "mercador": ("mercador-m-frente-r2.png", "mercador-f-frente-r2.png"),
    "penitente": ("penitente-m-frente-r2.png", "penitente-f-frente-r2.png"),
    "atirador": ("atirador-m-frente-r2.png", "atirador-f-frente-r2.png"),
    "ronin": ("ronin-m-frente-v2.png", "ronin-f-frente-v2.png"),
    "adamico": ("adamico-m-frente-r2.png", "adamico-f-frente-r2.png"),
}

WORLD = {
    "primordia": "orizon/plains/scenes/village/village--2026-10-29T04-32-04.png",
    "campo-primordia": "orizon/plains/scenes/field-primordia/field-primordia--2026-10-29T13-54-23.png",
    "planicie-orizon": "orizon/plains/scenes/landscape/landscape--2026-10-29T04-34-00.png",
    "auron": "orizon/plains/scenes/castle-auron/castle-auron--2026-10-29T13-58-42.png",
    "floresta-esquecimento": "orizon/forest/scenes/landscape/landscape--2026-10-29T04-42-39.png",
    "cavernas-negacao": "orizon/forest/scenes/caves-of-denial/caves-of-denial--2026-10-29T04-44-20.png",
    "ruinas-de-antes": "orizon/coast/scenes/ruins-of-before/ruins-of-before--2026-10-29T04-51-27.png",
    "costa-orizon": "orizon/coast/scenes/landscape/landscape--2026-10-29T04-49-34.png",
    "sacrario-perdido": "solari/desert/scenes/lost-sanctuary/lost-sanctuary--2026-10-29T05-30-48.png",
    "cascatas-zefiro": "solari/oasis/scenes/landscape/landscape--2026-10-29T05-22-52.png",
    "heliopolis": "solari/desert/scenes/castle-heliopolis/castle-heliopolis--2026-10-29T14-29-01.png",
    "zenite": "krost/icy-mountains/scenes/landscape/landscape--2026-10-29T00-01-07.png",
    "kalldera": "krost/volcanic/scenes/palace-kalldera/palace-kalldera--2026-10-29T04-57-02.png",
    "torres-estige": "krost/dark-valley/scenes/towers-of-estige/towers-of-estige--2026-10-29T05-06-12.png",
}


def save_webp(src: Path, dst: Path, max_size: tuple[int, int], quality: int) -> None:
    """Write src as a WebP no larger than max_size, keeping its aspect ratio and alpha.

    Args:
        src: source image (PNG or JPG).
        dst: destination .webp path; its folder is created when missing.
        max_size: (width, height) box the image is shrunk to fit; never enlarged.
        quality: WebP quality, 0-100.
    """
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        im.thumbnail(max_size, Image.LANCZOS)
        im.save(dst, "WEBP", quality=quality, method=6)


def prepare_dons() -> None:
    """Shrink the approved Tier I front concepts (male and female) of each Dom into assets/img/dons/."""
    for dom, (male, female) in DONS.items():
        for sex, name in (("m", male), ("f", female)):
            save_webp(DONS_SRC / dom / name, OUT / "img" / "dons" / f"{dom}-{sex}.webp", (640, 960), 84)


def prepare_world() -> None:
    """Shrink the world concepts into a large image and a small thumbnail each, in assets/img/mundo/."""
    for slug, rel in WORLD.items():
        src = WORLD_SRC / rel
        save_webp(src, OUT / "img" / "mundo" / f"{slug}.webp", (1600, 1067), 80)
        save_webp(src, OUT / "img" / "mundo" / f"{slug}-mini.webp", (360, 240), 74)


def prepare_clip() -> None:
    """Cut 14 silent seconds of the Primórdia walk (4:5) to a light H.264 loop plus its poster frame."""
    dst = OUT / "video" / "primordia.mp4"
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-ss", "4", "-t", "14", "-i", str(CLIP_SRC), "-an",
         "-vf", "scale=720:900", "-c:v", "libx264", "-profile:v", "main", "-pix_fmt", "yuv420p",
         "-crf", "28", "-preset", "slow", "-movflags", "+faststart", str(dst)],
        check=True,
    )
    poster = OUT / "video" / "primordia-poster.jpg"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-ss", "4", "-i", str(CLIP_SRC), "-frames:v", "1",
         "-vf", "scale=720:900", "-q:v", "4", str(poster)],
        check=True,
    )


def prepare_brand() -> None:
    """Copy the champagne wordmark and the two typefaces (Cinzel and Inter, both OFL) with their licences."""
    save_webp(LOGO_SRC, OUT / "img" / "advento-wordmark.webp", (1800, 464), 90)
    fonts = OUT / "fonts"
    fonts.mkdir(parents=True, exist_ok=True)
    for name in ("Cinzel.ttf", "Cinzel-OFL.txt", "Inter.woff2", "LICENSE.md"):
        target = "Inter-LICENSE.md" if name == "LICENSE.md" else name
        shutil.copyfile(FONTS_SRC / name, fonts / target)


if __name__ == "__main__":
    prepare_dons()
    prepare_world()
    prepare_clip()
    prepare_brand()
    total = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
    print(f"assets prontos: {total / 1_048_576:.1f} MB em {OUT}")

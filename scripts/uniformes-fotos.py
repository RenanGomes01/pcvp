"""
Processa as fotos reais dos uniformes (pasta raw-uniformes/, fora do Git):
remove o fundo com rembg, limpa sobras (cama, tomada, porta) e padroniza o
enquadramento em PNG transparente dentro de public/uniformes/.

Uso (ambiente Python isolado com rembg + Pillow):
    python scripts/uniformes-fotos.py

Saídas:
  public/uniformes/regata-masculina/laranja/{frente,costas}.png        1600×2000 (4:5)
  public/uniformes/manga-media-masculina/laranja/{frente,costas}.png   1600×2000
  public/uniformes/short-masculino/preto/{frente,costas}.png           1600×2000 (cintura → pés)
  public/uniformes/looks/<look>-{frente,costas}.png                    1200×1800 (2:3, corpo inteiro)

Os looks saem todos na MESMA escala e posição (altura do corpo = 93% da
foto, topo a 3,5%, centralizado), por isso o provador troca de foto sem pular
e os modos "Só Camisa"/"Só Short" usam o mesmo enquadramento.
"""

from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from rembg import new_session, remove
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw-uniformes"
OUT = ROOT / "public" / "uniformes"

# Onde começa o short (fração da altura do corpo, do topo da cabeça aos pés),
# ajustado olhando as fotos: logo abaixo da barra da regata.
SHORT_TOP = {"frente": 0.59, "costas": 0.59}

SESSION = new_session("isnet-general-use")


def source(name: str) -> Path:
    for ext in (".jpeg", ".jpg", ".png"):
        p = RAW / f"{name}{ext}"
        if p.exists():
            return p
    raise FileNotFoundError(f"raw-uniformes/{name}.(jpeg|jpg|png)")


def cutout(name: str) -> Image.Image:
    """Remove o fundo e mantém só a pessoa (maior região conectada)."""
    img = ImageOps.exif_transpose(Image.open(source(name))).convert("RGB")
    # fotos de 3120×4160 são reduzidas antes (mais rápido, mesma qualidade final)
    if max(img.size) > 2400:
        img.thumbnail((1800, 2400), Image.LANCZOS)
    rgba = remove(img, session=SESSION, post_process_mask=True)
    a = np.array(rgba.getchannel("A"))
    solid = a > 40
    labels, n = ndimage.label(solid)
    if n > 1:
        sizes = ndimage.sum(solid, labels, range(1, n + 1))
        keep = labels == (int(np.argmax(sizes)) + 1)
        # o que estiver colado no corpo (ex.: dedos semitransparentes) fica
        keep = ndimage.binary_dilation(keep, iterations=6)
        a = np.where(keep, a, 0)
    a = np.where(a < 12, 0, a).astype(np.uint8)
    rgba.putalpha(Image.fromarray(a))
    return rgba


def bbox(img: Image.Image) -> tuple[int, int, int, int]:
    a = np.array(img.getchannel("A")) > 40
    ys, xs = np.where(a)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def place(img: Image.Image, box, size, scale, top=None, bottom_flush=False) -> Image.Image:
    """Recorta `box`, escala e posiciona centralizado num canvas transparente."""
    W, H = size
    piece = img.crop(box)
    w, h = round(piece.width * scale), round(piece.height * scale)
    piece = piece.resize((w, h), Image.LANCZOS)
    canvas = Image.new("RGBA", size, (0, 0, 0, 0))
    x = (W - w) // 2
    y = H - h if bottom_flush else (top if top is not None else (H - h) // 2)
    canvas.alpha_composite(piece, (x, y))
    return canvas


def fade_top(img: Image.Image, px: int) -> Image.Image:
    """Suaviza a borda de cima (corte reto na cintura do short)."""
    a = np.array(img.getchannel("A")).astype(np.float32)
    ys = np.where(a.max(axis=1) > 0)[0]
    if len(ys):
        y0 = ys[0]
        ramp = np.clip((np.arange(a.shape[0]) - y0) / px, 0, 1)[:, None]
        a *= ramp
    img.putalpha(Image.fromarray(a.astype(np.uint8)))
    return img


def save(img: Image.Image, path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, optimize=True)
    print("ok", path.relative_to(ROOT), img.size)


def closeups(prefix: str, dest: str):
    """Par frente/costas no mesmo enquadramento (as fotos têm resoluções diferentes,
    então a escala é por foto); corte na base da foto fica rente à base."""
    W, H = 1600, 2000
    for side in ("frente", "costas"):
        img = cutout(f"{prefix}-{side}")
        b = bbox(img)
        scale = min(W * 0.88 / (b[2] - b[0]), H * 0.94 / (b[3] - b[1]))
        cut_bottom = b[3] >= img.height - 3
        out = place(img, b, (W, H), scale, top=round(H * 0.04), bottom_flush=cut_bottom)
        save(out, OUT / dest / f"{side}.png")


def looks_and_short():
    W, H = 1200, 1800
    pairs = {
        "masculino-regata-laranja-short-preto": "look-regata-short",
        "masculino-manga-media-laranja-short-preto": "look-manga-media-short",
    }
    for look_id, prefix in pairs.items():
        for side in ("frente", "costas"):
            img = cutout(f"{prefix}-{side}")
            b = bbox(img)
            bw, bh = b[2] - b[0], b[3] - b[1]
            scale = min(H * 0.93 / bh, W * 0.94 / bw)
            save(place(img, b, (W, H), scale, top=round(H * 0.035)), OUT / "looks" / f"{look_id}-{side}.png")

            if prefix == "look-regata-short":
                # short: da cintura (logo abaixo da barra da regata) aos pés
                y0 = b[1] + round(bh * SHORT_TOP[side])
                # as mãos ficam ao lado do short: apaga o que estiver fora da
                # largura do short (medida abaixo da ponta dos dedos)
                a = np.array(img.getchannel("A"))
                yr = b[1] + round(bh * 0.68)
                xs = np.where(a[yr] > 40)[0]
                pad = round(bw * 0.02)
                x0, x1 = int(xs.min()) - pad, int(xs.max()) + pad
                yh = b[1] + round(bh * 0.66)
                a[:yh, :x0] = 0
                a[:yh, x1:] = 0
                img = img.copy()
                img.putalpha(Image.fromarray(a))
                low = (x0, y0, x1, b[3])
                lw, lh = low[2] - low[0], low[3] - low[1]
                SW, SH = 1600, 2000
                s2 = min(SW * 0.86 / lw, SH * 0.92 / lh)
                short = place(img, low, (SW, SH), s2, top=round(SH * 0.04))
                save(fade_top(short, 24), OUT / "short-masculino" / "preto" / f"{side}.png")


def drop_placeholder_sides():
    """As cores com foto real só têm frente e costas: remove as laterais ilustrativas."""
    for d in ("regata-masculina/laranja", "manga-media-masculina/laranja", "short-masculino/preto"):
        for side in ("lado-dir", "lado-esq"):
            p = OUT / d / f"{side}.png"
            if p.exists():
                p.unlink()
                print("removido", p.relative_to(ROOT))


if __name__ == "__main__":
    closeups("regata-close", "regata-masculina/laranja")
    closeups("manga-media-close", "manga-media-masculina/laranja")
    looks_and_short()
    drop_placeholder_sides()

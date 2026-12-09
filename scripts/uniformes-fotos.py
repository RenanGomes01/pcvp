"""
Padroniza os renders das peças (raw-pecas/, fora do Git) para a loja.

Os PNGs brutos JÁ VÊM com fundo transparente: aqui não há remoção de fundo
(nada de rembg), só Pillow. A transparência original é preservada.

Para cada peça:
  1. corta as sobras transparentes (bbox do alfa, ignorando poeira < 8);
  2. coloca todos os ângulos na MESMA altura e centralizados (ombro e barra
     na mesma linha em todos), para o giro da Visão 3D não pular;
  3. redimensiona com alfa pré-multiplicado (sem halo cinza nas bordas) e
     salva PNG 1600×2000 (4:5) com paleta otimizada (libimagequant).
O "detalhe" (close do peito) ocupa o quadro inteiro, sem margem.

Uso (só precisa de Pillow):
    python3 scripts/uniformes-fotos.py [--conferencia caminho.png]

Saídas:
  public/uniformes/manga-media-masculina/laranja/{frente,diagonal,lateral,costas,diagonal-2,detalhe}.png
  public/uniformes/regata-masculina/laranja/{frente,diagonal,costas,diagonal-2,detalhe}.png
  public/uniformes/short-masculino/preto/{frente,diagonal,costas}.png
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, features

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw-pecas"
OUT = ROOT / "public" / "uniformes"

W, H = 1600, 2000
MARGIN_W, MARGIN_H = 0.88, 0.88  # fração do quadro que a peça pode ocupar

# pasta de saída → {ângulo: arquivo bruto}, na ordem do giro
PIECES = {
    "manga-media-masculina/laranja": {
        "frente": "media-frente",
        "diagonal": "media-diagonal1",
        "lateral": "media-lateral",
        "costas": "media-costa",
        "diagonal-2": "medial-diagonal2",
        "detalhe": "meida-peito",
    },
    "regata-masculina/laranja": {
        "frente": "regata-frente",
        "diagonal": "regata-diagonal1",
        "costas": "regata-costa",
        "diagonal-2": "regata-diagonal2",
        "detalhe": "regata-peito",
    },
    "short-masculino/preto": {
        "frente": "short-frente",
        "diagonal": "short-diagonal",
        "costas": "short-costa",
    },
}

# ângulos antigos que não existem mais nessas cores (fotos de teste anteriores)
STALE = ("lado-dir", "lado-esq")


def load(name: str) -> Image.Image:
    img = Image.open(RAW / f"{name}.png").convert("RGBA")
    box = img.getchannel("A").point(lambda v: 255 if v >= 8 else 0).getbbox()
    if not box:
        raise RuntimeError(f"{name}: imagem vazia")
    return img.crop(box)


def resize(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    # alfa pré-multiplicado: a cor escondida nos pixels transparentes não vaza na borda
    return img.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")


def place(img: Image.Image, scale: float) -> Image.Image:
    piece = resize(img, (round(img.width * scale), round(img.height * scale)))
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(piece, ((W - piece.width) // 2, (H - piece.height) // 2))
    return canvas


def process(folder: str, angles: dict[str, str]) -> dict[str, Image.Image]:
    imgs = {k: load(v) for k, v in angles.items()}
    spin = {k: v for k, v in imgs.items() if k != "detalhe"}
    # mesma altura final para todos os ângulos: a maior que cabe em todos
    target_h = min(min(H * MARGIN_H, W * MARGIN_W * im.height / im.width) for im in spin.values())
    out = {k: place(im, target_h / im.height) for k, im in spin.items()}
    if "detalhe" in imgs:
        d = imgs["detalhe"]
        out["detalhe"] = place(d, min(W / d.width, H / d.height))
    dest = OUT / folder
    dest.mkdir(parents=True, exist_ok=True)
    for k, im in out.items():
        p = dest / f"{k}.png"
        save_png(im, p)
        print(f"ok {p.relative_to(ROOT)}  {p.stat().st_size / 1e6:.2f} MB")
    for k in STALE:
        (dest / f"{k}.png").unlink(missing_ok=True)
    return out


def save_png(im: Image.Image, path: Path):
    """PNG com paleta de 256 cores + alfa (libimagequant, com dithering): ~70%
    menor e visualmente igual nos degradês. Sem libimagequant, salva sem perda."""
    if features.check_feature("libimagequant"):
        im = im.quantize(256, method=Image.Quantize.LIBIMAGEQUANT, dither=Image.Dither.FLOYDSTEINBERG)
    im.save(path, optimize=True)


def checker(size, s=16):
    im = Image.new("RGB", size, "#e9e9e9")
    d = ImageDraw.Draw(im)
    for y in range(0, size[1], s):
        for x in range(0, size[0], s):
            if (x // s + y // s) % 2:
                d.rectangle([x, y, x + s - 1, y + s - 1], fill="#c4c4c4")
    return im


def conferencia(results: dict[str, dict[str, Image.Image]], path: Path):
    """Por peça: ângulos sobre xadrez (com guias de topo/base/centro do giro),
    os mesmos sobre fundo escuro e um recorte 100% da barra (nitidez/áreas escuras)."""
    tw, th = 240, 300
    cols = max(len(r) for r in results.values()) + 1
    sheet = Image.new("RGB", (tw * cols, (th * 2 + 40) * len(results)), "white")
    d = ImageDraw.Draw(sheet)
    for r, (folder, imgs) in enumerate(results.items()):
        y0 = r * (th * 2 + 40)
        d.text((6, y0 + 6), folder, fill="black")
        for c, (k, im) in enumerate(imgs.items()):
            small = resize(im, (tw, th))
            light = checker((tw, th))
            light.paste(small, (0, 0), small)
            dark = Image.new("RGB", (tw, th), "#0d0d0d")
            dark.paste(small, (0, 0), small)
            g = ImageDraw.Draw(light)
            if k != "detalhe":
                a = small.getchannel("A").point(lambda v: 255 if v >= 8 else 0).getbbox()
                for yy in (a[1], a[3]):
                    g.line([(0, yy), (tw, yy)], fill=(255, 0, 0))
                g.line([(tw // 2, 0), (tw // 2, th)], fill=(0, 120, 255))
            sheet.paste(light, (c * tw, y0 + 22))
            sheet.paste(dark, (c * tw, y0 + 22 + th))
            d.text((c * tw + 6, y0 + 22 + th * 2 + 2), k, fill="black")
        # recorte 100% da barra da frente (degradê/estampa escuros)
        f = imgs["frente"]
        a = f.getchannel("A").getbbox()
        cx, by = (a[0] + a[2]) // 2, a[3]
        crop = f.crop((cx - tw // 2 - 200, by - th - 40 + 0, cx - tw // 2 - 200 + tw, by - 40 + 0))
        z = checker(crop.size)
        z.paste(crop, (0, 0), crop)
        sheet.paste(z, ((cols - 1) * tw, y0 + 22))
        d.text(((cols - 1) * tw + 6, y0 + 22 + th + 4), "barra 100%", fill="black")
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path)
    print("conferência", path)


if __name__ == "__main__":
    results = {folder: process(folder, angles) for folder, angles in PIECES.items()}
    if "--conferencia" in sys.argv:
        conferencia(results, Path(sys.argv[sys.argv.index("--conferencia") + 1]))

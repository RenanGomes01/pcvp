"""
Processa as fotos reais das PEÇAS (estendidas sobre o lençol) da pasta
raw-pecas/ (fora do Git): remove o fundo com rembg, descarta objetos soltos
(celular, carregador, chinelo nas bordas) e padroniza o enquadramento em PNG
transparente dentro de public/uniformes/.

Uso (ambiente isolado com uv + Python 3.12):
    uv venv --python 3.12 .venv-fotos
    uv pip install --python .venv-fotos/bin/python "rembg[cpu]" pillow
    .venv-fotos/bin/python scripts/uniformes-fotos.py [--conferencia caminho.png] [--modelo isnet-general-use]

Saídas (1600×2000, 4:5, peça centralizada com a mesma margem):
  public/uniformes/regata-masculina/laranja/{frente,costas}.png
  public/uniformes/manga-media-masculina/laranja/{frente,costas}.png
  public/uniformes/short-masculino/preto/{frente,costas}.png
  folha de conferência (padrão: public/uniformes/_conferencia-pecas.png)
"""

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps
from rembg import new_session, remove
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw-pecas"
OUT = ROOT / "public" / "uniformes"

# destino → arquivo bruto (sem extensão). As fotos da regata vieram com os
# nomes trocados (o arquivo "regata-frente" mostra as costas): corrigido aqui.
PIECES = {
    "regata-masculina/laranja/frente": "regata-costas",
    "regata-masculina/laranja/costas": "regata-frente",
    "manga-media-masculina/laranja/frente": "manga-media-frente",
    "manga-media-masculina/laranja/costas": "manga-media-costas",
    "short-masculino/preto/frente": "short-frente",
    "short-masculino/preto/costas": "short-costas",
}

W, H = 1600, 2000


def arg(flag: str, default: str | None = None) -> str | None:
    return sys.argv[sys.argv.index(flag) + 1] if flag in sys.argv else default


SESSION = new_session(arg("--modelo", "isnet-general-use"))


def source(name: str) -> Path:
    for ext in (".jpeg", ".jpg", ".png"):
        p = RAW / f"{name}{ext}"
        if p.exists():
            return p
    raise FileNotFoundError(f"raw-pecas/{name}.(jpeg|jpg|png)")


def cutout(name: str) -> Image.Image:
    img = ImageOps.exif_transpose(Image.open(source(name))).convert("RGB")
    if max(img.size) > 2400:
        img.thumbnail((1800, 2400), Image.LANCZOS)
    rgba = remove(img, session=SESSION)
    a = np.array(rgba.getchannel("A"))
    solid = a > 128
    # só a peça: maior região conectada (descarta celular, chinelo etc.)
    labels, n = ndimage.label(solid)
    if n == 0:
        raise RuntimeError(f"{name}: nada detectado")
    sizes = ndimage.sum(solid, labels, range(1, n + 1))
    piece = labels == (int(np.argmax(sizes)) + 1)
    # buracos internos (área escura do degradê confundida com fundo) são
    # preenchidos: nada da estampa fica transparente
    filled = ndimage.binary_fill_holes(piece)
    # remove fiapos finos (etiqueta, linha solta) sem afinar o contorno
    opened = ndimage.binary_opening(filled, structure=np.ones((3, 3)), iterations=4)
    lab, k = ndimage.label(opened)
    if k:
        filled = lab == (int(np.argmax(ndimage.sum(opened, lab, range(1, k + 1)))) + 1)
    # mantém a suavidade do rembg só numa faixa fina do contorno
    near = ndimage.binary_dilation(filled, iterations=3)
    inner = ndimage.binary_erosion(filled, iterations=3)
    alpha = np.where(inner, 255, np.where(near, a, 0)).astype(np.uint8)
    # etiqueta pendurada abaixo da barra: linhas do fim com menos de 25% da
    # largura da peça são descartadas
    widths = (alpha > 128).sum(axis=1)
    rows = np.where(widths > 0)[0]
    y = rows[-1]
    while y > rows[0] and widths[y] < widths.max() * 0.25:
        y -= 1
    alpha[y + 1 :] = 0
    rgba.putalpha(Image.fromarray(alpha).filter(ImageFilter.GaussianBlur(0.6)))
    return rgba


def frame(img: Image.Image) -> Image.Image:
    a = np.array(img.getchannel("A")) > 40
    ys, xs = np.where(a)
    piece = img.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    scale = min(W * 0.86 / piece.width, H * 0.86 / piece.height)
    piece = piece.resize((round(piece.width * scale), round(piece.height * scale)), Image.LANCZOS)
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    canvas.alpha_composite(piece, ((W - piece.width) // 2, (H - piece.height) // 2))
    return canvas


def checker(size, s=14):
    im = Image.new("RGB", size, "#e6e6e6")
    d = ImageDraw.Draw(im)
    for y in range(0, size[1], s):
        for x in range(0, size[0], s):
            if (x // s + y // s) % 2:
                d.rectangle([x, y, x + s - 1, y + s - 1], fill="#b4b4b4")
    return im


def conferencia(outputs: dict, raws: dict, path: Path):
    """Uma coluna por peça; linhas: foto bruta | xadrez | fundo claro | fundo
    escuro | máscara (branco = mantido; manchas pretas dentro = recorte indevido)."""
    tw, th = 320, 400
    rows = ["bruta", "xadrez", "claro", "escuro", "mascara"]
    sheet = Image.new("RGB", (110 + tw * len(outputs), 30 + th * len(rows)), "white")
    d = ImageDraw.Draw(sheet)
    for j, r in enumerate(rows):
        d.text((8, 30 + j * th + th // 2), r, fill="black")
    for i, (dest, img) in enumerate(outputs.items()):
        x = 110 + i * tw
        d.text((x + 6, 10), dest.replace("/laranja", "").replace("/preto", ""), fill="black")
        small = img.copy()
        small.thumbnail((tw, th))
        raw = raws[dest].convert("RGB")
        raw.thumbnail((tw, th))
        tiles = [raw]
        for bg in (None, "#f4f1ec", "#0d0d0d"):
            base = checker(small.size) if bg is None else Image.new("RGB", small.size, bg)
            base.paste(small, (0, 0), small)
            tiles.append(base)
        tiles.append(small.getchannel("A").convert("RGB"))
        for j, t in enumerate(tiles):
            sheet.paste(t, (x + (tw - t.width) // 2, 30 + j * th + (th - t.height) // 2))
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path)
    print("conferência", path)


if __name__ == "__main__":
    outputs, raws = {}, {}
    for dest, name in PIECES.items():
        out = frame(cutout(name))
        p = OUT / f"{dest}.png"
        p.parent.mkdir(parents=True, exist_ok=True)
        out.save(p, optimize=True)
        print("ok", p.relative_to(ROOT))
        outputs[dest] = out
        raws[dest] = ImageOps.exif_transpose(Image.open(source(name)))
    conferencia(outputs, raws, Path(arg("--conferencia", str(OUT / "_conferencia-pecas.png"))))

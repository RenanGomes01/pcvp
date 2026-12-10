"""
Divide as imagens duplas (frente | costas lado a lado) da nova remessa e
publica as metades na loja. Só precisa de Pillow.

Entrada: raw-pecas/nova-remessa/ (fora do Git). Para cada peça do MAPA aceita,
nesta ordem de preferência:
  1. versões finais já separadas (ex.: renders 2K do Flow):
       <base>-frente.png  e  <base>-costas.png
  2. a imagem dupla, cortada exatamente ao meio (esquerda = frente,
     direita = costas):
       <base>-frente-costas.{png,jpg,jpeg}

Para cada par:
  - recorta a sobra em volta da peça: pelo alfa (PNG transparente) ou, em foto
    com fundo, pela diferença para a cor do canto;
  - frente e costas ficam na MESMA escala e centralizadas (o giro não pula);
  - salva em public/uniformes/<slug>/<cor>/{frente,costas}.<ext> em 1600×2000:
    PNG com alfa (transparente) ou JPG (foto com fundo, que é mantido);
  - apaga os placeholders ilustrativos daquela cor (lado-dir, lado-esq…);
  - registra a cor em config/uniformes-fotos.json (o site passa a mostrar
    "Foto real" e só os ângulos reais, sem editar código).

Uso:
    python3 scripts/uniformes-dividir.py [--conferencia caminho.png]

Peças ausentes são apenas listadas (o mapeamento fica pronto para quando os
arquivos chegarem).
"""

import json
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, features

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw-pecas" / "nova-remessa"
OUT = ROOT / "public" / "uniformes"
MANIFEST = ROOT / "config" / "uniformes-fotos.json"

W, H = 1600, 2000
MARGIN = 0.88  # fração do quadro que a peça pode ocupar
BG_TOLERANCE = 28  # diferença (0–255) para considerar um pixel "fundo"

# pasta de saída (<slug>/<cor>) → prefixo dos arquivos em raw-pecas/nova-remessa/.
# Renders já separados por ângulo (ex.: media-branca-frente/diagonal/costa.png)
# vão pelo scripts/uniformes-fotos.py; este script é só para imagens DUPLAS.
MAPA = {
    "short-feminino/laranja": "short-fem-laranja",
    "short-feminino/preto": "short-fem-preto",
}

EXTS = (".png", ".jpg", ".jpeg", ".PNG", ".JPG", ".JPEG")


def find(name: str) -> Path | None:
    return next((RAW / f"{name}{e}" for e in EXTS if (RAW / f"{name}{e}").exists()), None)


def has_alpha(img: Image.Image) -> bool:
    if img.mode not in ("RGBA", "LA", "P"):
        return False
    a = img.convert("RGBA").getchannel("A")
    corners = [a.getpixel(p) for p in ((0, 0), (a.width - 1, 0), (0, a.height - 1), (a.width - 1, a.height - 1))]
    return min(corners) < 250


def background(img: Image.Image) -> tuple[int, int, int]:
    """Cor do fundo: mediana dos 4 cantos (8×8 px cada)."""
    rgb = img.convert("RGB")
    s = 8
    boxes = [(0, 0), (rgb.width - s, 0), (0, rgb.height - s), (rgb.width - s, rgb.height - s)]
    cols = [rgb.crop((x, y, x + s, y + s)).resize((1, 1), Image.BOX).getpixel((0, 0)) for x, y in boxes]
    return tuple(sorted(c[i] for c in cols)[1] for i in range(3))  # type: ignore[return-value]


def trim(img: Image.Image, transparent: bool, bg: tuple[int, int, int]) -> Image.Image:
    if transparent:
        mask = img.getchannel("A").point(lambda v: 255 if v >= 8 else 0)
    else:
        diff = ImageChops.difference(img.convert("RGB"), Image.new("RGB", img.size, bg)).convert("L")
        mask = diff.point(lambda v: 255 if v > BG_TOLERANCE else 0)
    box = mask.getbbox()
    if not box:
        raise RuntimeError("metade vazia (nenhuma peça encontrada)")
    pad = 4
    box = (max(0, box[0] - pad), max(0, box[1] - pad), min(img.width, box[2] + pad), min(img.height, box[3] + pad))
    return img.crop(box)


def resize(img: Image.Image, size: tuple[int, int]) -> Image.Image:
    if img.mode == "RGBA":  # alfa pré-multiplicado: sem halo cinza na borda
        return img.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA")
    return img.resize(size, Image.LANCZOS)


def load_pair(base: str) -> tuple[Image.Image, Image.Image, str] | None:
    f, c = find(f"{base}-frente"), find(f"{base}-costas")
    if f and c:
        return Image.open(f), Image.open(c), f"{f.name} + {c.name}"
    dupla = find(f"{base}-frente-costas")
    if not dupla:
        return None
    img = Image.open(dupla)
    mid = img.width // 2
    return img.crop((0, 0, mid, img.height)), img.crop((mid, 0, img.width, img.height)), f"{dupla.name} (dividida ao meio)"


def process(folder: str, base: str) -> dict[str, Image.Image] | None:
    pair = load_pair(base)
    if not pair:
        print(f"-- {folder}: aguardando {base}-frente-costas.(jpg|png) ou {base}-frente.png + {base}-costas.png")
        return None
    frente, costas, origem = pair
    transparent = has_alpha(frente) and has_alpha(costas)
    mode = "RGBA" if transparent else "RGB"
    frente, costas = frente.convert(mode), costas.convert(mode)
    bg = background(frente)
    pieces = {"frente": trim(frente, transparent, bg), "costas": trim(costas, transparent, bg)}

    # mesma escala nas duas vistas: a maior que faz as duas caberem na margem
    scale = min(min(W * MARGIN / im.width, H * MARGIN / im.height) for im in pieces.values())
    fill = (0, 0, 0, 0) if transparent else bg
    out: dict[str, Image.Image] = {}
    for k, im in pieces.items():
        im = resize(im, (round(im.width * scale), round(im.height * scale)))
        canvas = Image.new(mode, (W, H), fill)
        pos = ((W - im.width) // 2, (H - im.height) // 2)
        if transparent:
            canvas.alpha_composite(im, pos)
        else:
            canvas.paste(im, pos)
        out[k] = canvas

    ext = "png" if transparent else "jpg"
    dest = OUT / folder
    dest.mkdir(parents=True, exist_ok=True)
    for old in dest.iterdir():  # placeholders e versões anteriores desta cor
        if old.suffix.lower() in (".png", ".jpg", ".jpeg") and old.name not in (f"frente.{ext}", f"costas.{ext}"):
            old.unlink()
    for k, im in out.items():
        p = dest / f"{k}.{ext}"
        if transparent:
            if features.check_feature("libimagequant"):
                im = im.quantize(256, method=Image.Quantize.LIBIMAGEQUANT, dither=Image.Dither.FLOYDSTEINBERG)
            im.save(p, optimize=True)
        else:
            im.save(p, quality=90, optimize=True, progressive=True)
        print(f"ok {p.relative_to(ROOT)}  {p.stat().st_size / 1e6:.2f} MB  ← {origem}")

    manifest = json.loads(MANIFEST.read_text()) if MANIFEST.exists() else {}
    entry: dict = {"angles": ["frente", "costas"]}
    if ext != "png":
        entry["ext"] = ext
    manifest[folder] = entry
    MANIFEST.write_text(
        "{\n" + ",\n".join(f"  {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}" for k, v in manifest.items()) + "\n}\n"
    )
    return out


def conferencia(results: dict[str, dict[str, Image.Image]], path: Path):
    """Frente e costas de cada peça lado a lado, com guias de topo/base/centro."""
    tw, th = 240, 300
    sheet = Image.new("RGB", (tw * 2 * max(1, len(results)), th + 24), "#e9e9e9")
    d = ImageDraw.Draw(sheet)
    for i, (folder, imgs) in enumerate(results.items()):
        for j, (k, im) in enumerate(imgs.items()):
            small = resize(im, (tw, th))
            x = (i * 2 + j) * tw
            if small.mode == "RGBA":
                sheet.paste(small, (x, 0), small)
            else:
                sheet.paste(small, (x, 0))
            d.line([(x + tw // 2, 0), (x + tw // 2, th)], fill=(0, 120, 255))
            d.text((x + 6, th + 6), f"{folder} · {k}", fill="black")
    path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(path)
    print("conferência", path)


if __name__ == "__main__":
    RAW.mkdir(parents=True, exist_ok=True)
    results = {f: r for f, b in MAPA.items() if (r := process(f, b))}
    if results and "--conferencia" in sys.argv:
        conferencia(results, Path(sys.argv[sys.argv.index("--conferencia") + 1]))
    print(f"{len(results)}/{len(MAPA)} peças publicadas.")

"""
Gera a pincelada do slogan do hero ("De suor e areia / Levantamos gigantes"),
copiando o formato da arte oficial `public/pcvp.png`.

A faixa é ESCALONADA como as linhas do slogan: em cima (atrás de "DE SUOR E
AREIA") o preto é mais curto; embaixo (atrás de "LEVANTAMOS GIGANTES", maior)
ele vai quase de ponta a ponta. A moldura laranja contorna esse degrau, sobe em
fios no canto superior direito e solta uma cauda amarelada embaixo à esquerda.

Cada camada é a união de fios de pincel que afinam nas pontas. Um fio fica numa
"altura" v (distância perpendicular ao eixo inclinado da faixa) e sua extensão
horizontal vem do perfil daquela altura, então o degrau aparece sozinho.
Semente fixa: rodar de novo produz exatamente os mesmos arquivos.

Sistema de coordenadas: viewBox 1000×360 (1 unidade = 0,1% da largura do selo).
Medidas tiradas da referência (512 px de largura → ×1,953):
  - eixo da faixa: y = 168 − 0,07·(x − 500)
  - preto de cima (linha 1): v ∈ [−88, −22], x ≈ 90…830
  - preto de baixo (linha 2): v ∈ [−22, +98], x ≈ 22…988 (afina à direita embaixo)

Saída: public/slogan/pincel-*.svg e components/site/slogan-brush.ts.
Uso (na raiz do projeto): python3 scripts/slogan-pincel.py
"""
import json
import math
import random

SLOPE = -0.07
VIEW_H = 360


def cy(x):
    return 168 + SLOPE * (x - 500)


def fmt(v):
    return f"{v:.0f}"


def streak(rng, xa, xb, v, th, step=50):
    """Fio de pincel: afina nas pontas (ponta aguda); espessura e eixo ondulam de leve."""
    if xb - xa < 20:
        return ""
    n = max(3, int((xb - xa) / step))
    ph, ph2 = rng.uniform(0, 6.28), rng.uniform(0, 6.28)
    top, bot = [], []
    for i in range(n + 1):
        t = i / n
        x = xa + (xb - xa) * t
        env = math.sin(math.pi * t) ** 0.45
        wob = 1 + 0.25 * math.sin(ph + t * 9) + 0.15 * math.sin(ph2 + t * 23)
        h = th / 2 * env * wob
        y = cy(x) + v + 2.5 * math.sin(ph2 + t * 5)
        top.append((x, y - h * (0.8 + 0.4 * rng.random())))
        bot.append((x, y + h * (0.8 + 0.4 * rng.random())))
    pts = top + bot[::-1]
    mids = [((pts[i][0] + pts[(i + 1) % len(pts)][0]) / 2, (pts[i][1] + pts[(i + 1) % len(pts)][1]) / 2) for i in range(len(pts))]
    d = f"M{fmt(mids[-1][0])} {fmt(mids[-1][1])}"
    for i in range(len(pts)):
        d += f"Q{fmt(pts[i][0])} {fmt(pts[i][1])} {fmt(mids[i][0])} {fmt(mids[i][1])}"
    return d + "Z"


def lerp(a, b, t):
    return a + (b - a) * max(0.0, min(1.0, t))


# ---- perfis: extensão (esquerda, direita) de cada altura v ----------------------

def ink_profile(v):
    if v < -22:  # degrau de cima: atrás de "DE SUOR E AREIA"
        t = (v + 88) / 66
        return lerp(150, 90, t), lerp(790, 830, t)
    t = (v + 22) / 120  # faixa de baixo: atrás de "LEVANTAMOS GIGANTES"
    return lerp(22, 34, t), 988 - 100 * t * t


def orange_profile(v):
    if v < -88:  # topo: fios que sobem no canto superior direito
        t = (v + 128) / 40
        return lerp(330, 130, t), lerp(900, 880, t)
    if v < -22:  # ao lado do degrau: laranja à esquerda e à direita do preto de cima
        t = (v + 88) / 66
        return lerp(110, 8, t), lerp(900, 990, t)
    if v < 96:
        return 0, 1000
    t = (v - 96) / 50  # base: cauda que escorre para a esquerda
    return lerp(6, 14, t), lerp(975, 430, t)


def layer(seed, count, v_lo, v_hi, profile, th_lo, th_hi, jitter=45):
    rng = random.Random(seed)
    d = []
    for k in range(count):
        v = v_lo + (v_hi - v_lo) * (k + rng.random()) / count
        lo, hi = profile(v)
        xa = lo + rng.uniform(-jitter * 0.4, jitter)
        xb = hi - rng.uniform(-jitter * 0.4, jitter)
        if rng.random() < 0.25:
            xa += rng.uniform(0, jitter * 2)
        if rng.random() < 0.25:
            xb -= rng.uniform(0, jitter * 2)
        d.append(streak(rng, max(-5, xa), min(1005, xb), v, rng.uniform(th_lo, th_hi)))
    return "".join(d)


def wisps(seed, count, zone, lmin, lmax, th_lo, th_hi):
    """Fios soltos dentro de uma zona (x0, x1, v0, v1)."""
    x0, x1, v0, v1 = zone
    rng = random.Random(seed)
    d = []
    for _ in range(count):
        length = rng.uniform(lmin, lmax)
        xa = rng.uniform(x0, max(x0, x1 - length))
        d.append(streak(rng, xa, min(x1, xa + length), rng.uniform(v0, v1), rng.uniform(th_lo, th_hi), 40))
    return "".join(d)


def dots(seed, boxes):
    rng = random.Random(seed)
    out = []
    for (x0, x1, v0, v1, n, r0, r1) in boxes:
        for _ in range(n):
            x = rng.uniform(x0, x1)
            out.append([round(x), round(cy(x) + rng.uniform(v0, v1)), round(rng.uniform(r0, r1), 1)])
    return out


res = {
    "orange": layer(1, 64, -128, 146, orange_profile, 12, 26),
    "ember": layer(2, 18, -110, 120, orange_profile, 6, 14, 90),
    "glow": wisps(3, 10, (560, 900, -126, -96), 90, 260, 4, 9)  # brilhos no topo direito
    + wisps(4, 12, (10, 420, 104, 146), 100, 300, 4, 10)  # cauda amarelada embaixo à esquerda
    + wisps(5, 6, (0, 120, -40, 60), 40, 110, 3, 7),  # ponta esquerda
    "ink": layer(6, 70, -88, 98, ink_profile, 14, 28, 40),
    "streaksLow": wisps(7, 9, (60, 880, 76, 96), 140, 460, 4, 9)  # fios laranja rasgando a base do preto
    + wisps(8, 5, (820, 990, -24, -12), 50, 150, 3, 7),  # degrau da direita
    "dotsOrange": dots(9, [(0, 50, -70, 100, 9, 2, 8), (950, 1000, -130, 80, 10, 2, 8), (220, 700, 120, 150, 9, 2, 6), (520, 680, -140, -126, 3, 2, 5)]),
    "dotsInk": dots(10, [(4, 50, -30, 80, 4, 2, 6), (955, 998, -40, 60, 4, 2, 6)]),
}

p = res


def svg(title, body):
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 {VIEW_H}">\n<!-- {title} — pincelada do slogan PCVP (gerada por scripts/slogan-pincel.py) -->\n'
        '<filter id="r" x="-2%" y="-10%" width="104%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.03 0.08" numOctaves="2" seed="3"/>'
        '<feDisplacementMap in="SourceGraphic" scale="7"/></filter>\n'
        f'<g filter="url(#r)">{body}</g>\n</svg>\n'
    )


open("public/slogan/pincel-laranja.svg", "w").write(
    svg("moldura laranja escalonada, laranja queimado e brilhos", f'<path fill="#ff6a00" d="{p["orange"]}"/><path fill="#e04e00" d="{p["ember"]}"/><path fill="#ffb21a" d="{p["glow"]}"/>')
)
open("public/slogan/pincel-preto.svg", "w").write(svg("núcleo preto escalonado", f'<path fill="#0a0a0a" d="{p["ink"]}"/>'))
open("public/slogan/pincel-fios.svg", "w").write(svg("fios laranja sobre o preto", f'<path fill="#ff7a00" d="{p["streaksLow"]}"/>'))
out = [
    "/**",
    f" * Respingos da pincelada do slogan (`[x, y, raio]` no viewBox 1000×{VIEW_H} das",
    " * camadas em `public/slogan/`). Ficam inline para cada um \"estourar\" na entrada.",
    " * Gerados com semente fixa por `scripts/slogan-pincel.py`.",
    " */",
    f"export const dotsOrange: [number, number, number][] = {json.dumps(p['dotsOrange'])};",
    f"export const dotsInk: [number, number, number][] = {json.dumps(p['dotsInk'])};",
]
open("components/site/slogan-brush.ts", "w").write("\n".join(out) + "\n")
print({k: len(v) for k, v in res.items()})

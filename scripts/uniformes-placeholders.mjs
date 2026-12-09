/**
 * Gera os placeholders da loja (`public/uniformes/`) para a vitrine funcionar
 * antes das fotos reais. Rode com: `node scripts/uniformes-placeholders.mjs`
 *
 * Gera, para cada peça/cor do catálogo:
 *   public/uniformes/<peca>/<cor>/{frente,lado-dir,costas,lado-esq}.png  (800×1000)
 *   public/uniformes/recortes/<peca>-<cor>.png                           (600×900)
 * e também o manequim (máscara SVG) e os guias de encaixe dos recortes:
 *   public/uniformes/manequim/{masculino,feminino}.svg
 *   public/uniformes/recortes/_guia-{masculino,feminino}.png
 *
 * Os recortes usam EXATAMENTE o sistema de coordenadas do manequim (600×900),
 * por isso encaixam sem ajuste. As fotos reais devem seguir o mesmo enquadre
 * (ver public/uniformes/README.md). ⚠️ Rodar de novo SOBRESCREVE os PNGs:
 * só use enquanto as fotos reais não tiverem sido colocadas.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public/uniformes");
const rabbitD = readFileSync(join(root, "components/site/pcvp-rabbit.tsx"), "utf8").match(/ d="([^"]+)"/)[1];

const CX = 300;
/** Proporções do manequim (metade das larguras, em px no canvas 600×900). */
const BODY = {
  masculino: { S: 118, W: 88, H: 96, sy: 212, wy: 470, hy: 540, neck: 24, legLen: 150 },
  feminino: { S: 100, W: 70, H: 100, sy: 212, wy: 440, hy: 540, neck: 20, legLen: 92 },
};

/** Cores (mesmos ids de config/store.ts). */
const COLORS = {
  laranja: { body: "#ff6600", trim: "#141414", print: "#141414", logo: "#ffffff" },
  preto: { body: "#161616", trim: "#ff6600", print: "#ff6600", logo: "#ffffff" },
};

/** Catálogo de placeholders: peça → cores (deve bater com config/store.ts). */
const PIECES = [
  ["regata-masculina", "regata", "masculino", ["laranja", "preto"]],
  ["regata-feminina", "regata", "feminino", ["laranja", "preto"]],
  ["manga-media-masculina", "manga-media", "masculino", ["laranja", "preto"]],
  ["manga-media-feminina", "manga-media", "feminino", ["laranja", "preto"]],
  ["manga-longa-masculina", "manga-longa", "masculino", ["laranja", "preto"]],
  ["manga-longa-feminina", "manga-longa", "feminino", ["laranja", "preto"]],
  ["short-masculino", "short", "masculino", ["preto", "laranja"]],
  ["short-feminino", "short", "feminino", ["preto", "laranja"]],
];

const ANGLES = ["frente", "lado-dir", "costas", "lado-esq"];
const ANGLE_LABEL = { frente: "FRENTE", "lado-dir": "LADO DIREITO", costas: "COSTAS", "lado-esq": "LADO ESQUERDO" };

/* ------------------------------ geometria ------------------------------ */

const arm = (b, side) => {
  const s = side === "l" ? -1 : 1;
  return {
    A: [CX + s * (b.S - 4), b.sy + 28],
    E: [CX + s * (b.S + 20), b.sy + 200],
    Wr: [CX + s * (b.S + 28), b.sy + 392],
  };
};
const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
const pts = (...p) => p.map((x) => x.map((n) => n.toFixed(1)).join(",")).join(" ");

function mannequinSvg(b) {
  const leg = (s) => {
    const hip = [CX + s * 46, b.hy + 30];
    const knee = [CX + s * 52, b.hy + 190];
    const ankle = [CX + s * 54, 852];
    return `<polyline points="${pts(hip, knee)}" stroke-width="74"/><polyline points="${pts(knee, ankle)}" stroke-width="52"/>`;
  };
  const armEl = (side) => {
    const { A, E, Wr } = arm(b, side);
    const dir = side === "l" ? -1 : 1;
    return `<polyline points="${pts(A, E, Wr)}" stroke-width="38"/><ellipse cx="${Wr[0] + dir * 3}" cy="${Wr[1] + 30}" rx="19" ry="26"/>`;
  };
  const { S, W, H, sy, wy, hy, neck } = b;
  const torso = `M ${CX - 34},${sy - 8} Q ${CX - S + 8},${sy - 12} ${CX - S + 2},${sy + 22} Q ${CX - S + 16},${sy + 120} ${CX - W},${wy}
    Q ${CX - H - 8},${hy - 40} ${CX - H},${hy} L ${CX - H + 8},${hy + 60} L ${CX + H - 8},${hy + 60} L ${CX + H},${hy}
    Q ${CX + H + 8},${hy - 40} ${CX + W},${wy} Q ${CX + S - 16},${sy + 120} ${CX + S - 2},${sy + 22} Q ${CX + S - 8},${sy - 12} ${CX + 34},${sy - 8} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900">
  <g fill="#000" stroke="#000" stroke-linecap="round" stroke-linejoin="round" fill-rule="nonzero">
    <ellipse cx="${CX}" cy="92" rx="44" ry="52" stroke="none"/>
    <rect x="${CX - neck}" y="130" width="${neck * 2}" height="${sy - 120}" rx="${neck}" stroke="none"/>
    <path d="${torso}" stroke="none"/>
    ${armEl("l")}${armEl("r")}${leg(-1)}${leg(1)}
  </g>
</svg>`;
}

/** Hem curvo do tronco (compartilhado pelas camisas). */
const hem = (b) =>
  `L ${CX + b.W + 10},${b.wy} C ${CX + b.W + 16},${b.wy + 30} ${CX + b.H + 10},${b.hy - 34} ${CX + b.H + 8},${b.hy - 6} Q ${CX},${b.hy + 10} ${CX - b.H - 8},${b.hy - 6} C ${CX - b.H - 10},${b.hy - 34} ${CX - b.W - 16},${b.wy + 30} ${CX - b.W - 10},${b.wy}`;

function topBody(b, type, back) {
  const { S, sy } = b;
  if (type === "regata") {
    const neckY = sy + (back ? 22 : 72);
    return `M ${CX - 64},${sy - 6} L ${CX - 36},${sy - 6} Q ${CX},${neckY} ${CX + 36},${sy - 6} L ${CX + 64},${sy - 6}
      C ${CX + 72},${sy + 40} ${CX + S - 32},${sy + 66} ${CX + S - 22},${sy + 108} ${hem(b)}
      L ${CX - S + 22},${sy + 108} C ${CX - S + 32},${sy + 66} ${CX - 72},${sy + 40} ${CX - 64},${sy - 6} Z`;
  }
  const neckY = sy + (back ? 10 : 34);
  return `M ${CX - 40},${sy - 12} Q ${CX},${neckY} ${CX + 40},${sy - 12} L ${CX + S - 8},${sy + 2} Q ${CX + S + 12},${sy + 12} ${CX + S + 10},${sy + 40}
    L ${CX + S - 4},${sy + 104} ${hem(b)} L ${CX - S + 4},${sy + 104} L ${CX - S - 10},${sy + 40} Q ${CX - S - 12},${sy + 12} ${CX - S + 8},${sy + 2} Z`;
}

function sleeve(b, type, side, c) {
  if (type === "regata") return "";
  const { A, E, Wr } = arm(b, side);
  const start = lerp(A, E, -0.05);
  let line, end, prev;
  if (type === "manga-media") {
    end = lerp(A, E, 0.62);
    line = [start, end];
    prev = start;
  } else {
    end = lerp(E, Wr, 0.94);
    line = [start, E, end];
    prev = E;
  }
  const cuffStart = lerp(end, prev, 18 / Math.hypot(end[0] - prev[0], end[1] - prev[1]));
  return `<polyline points="${pts(...line)}" fill="none" stroke="${c.body}" stroke-width="${type === "manga-media" ? 58 : 52}" stroke-linejoin="round"/>
    <polyline points="${pts(cuffStart, end)}" fill="none" stroke="${c.trim}" stroke-width="${type === "manga-media" ? 58 : 52}"/>`;
}

function shortsPath(b) {
  const { W, H, hy, legLen } = b;
  const t = hy - 52;
  return {
    t,
    d: `M ${CX - W - 6},${t} L ${CX + W + 6},${t} C ${CX + H + 4},${t + 20} ${CX + H + 12},${hy} ${CX + H + 14},${hy + legLen}
      L ${CX + 6},${hy + legLen + 4} L ${CX + 2},${hy + 62} L ${CX - 2},${hy + 62} L ${CX - 6},${hy + legLen + 4}
      L ${CX - H - 14},${hy + legLen} C ${CX - H - 12},${hy} ${CX - H - 4},${t + 20} ${CX - W - 6},${t} Z`,
  };
}

const rabbit = (x, y, w, color) => {
  const s = w / 384;
  return `<g transform="translate(${(x - w / 2).toFixed(1)},${(y - (305 * s) / 2).toFixed(1)}) scale(${s.toFixed(4)})"><path d="${rabbitD}" fill="${color}" fill-rule="evenodd"/></g>`;
};
const text = (x, y, size, color, str, spacing = 2) =>
  `<text x="${x}" y="${y}" fill="${color}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="800" letter-spacing="${spacing}" text-anchor="middle">${str}</text>`;

const SHADE = `<linearGradient id="shade" x1="0" x2="1" y1="0" y2="0">
  <stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".3" stop-color="#000" stop-opacity="0"/>
  <stop offset=".55" stop-color="#fff" stop-opacity=".1"/><stop offset=".8" stop-color="#000" stop-opacity="0"/>
  <stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>`;

/** Peça desenhada nas coordenadas do manequim (frente ou costas). */
function garment(b, category, colorId, back) {
  const c = COLORS[colorId];
  if (category === "short") {
    const { t, d } = shortsPath(b);
    const legY = b.hy + b.legLen;
    const stripe = (s) =>
      `<line x1="${CX + s * (b.H + 2)}" y1="${t + 28}" x2="${CX + s * (b.H + 12)}" y2="${legY - 6}" stroke="${c.trim}" stroke-width="9" stroke-linecap="round"/>`;
    return `<path d="${d}" fill="${c.body}"/><path d="${d}" fill="url(#shade)"/>
      <path d="M ${CX - b.W - 6},${t} L ${CX + b.W + 6},${t} L ${CX + b.W + 9},${t + 18} L ${CX - b.W - 9},${t + 18} Z" fill="${c.trim}"/>
      ${stripe(-1)}${stripe(1)}
      ${back ? text(CX + 52, legY - 22, 16, c.print, "PCVP", 1) : `${rabbit(CX - 52, legY - 34, 40, c.logo)}<path d="M ${CX - 6},${t + 18} q 6,26 0,40 M ${CX + 6},${t + 18} q -6,26 0,40" stroke="${c.logo}" stroke-width="3" fill="none" stroke-linecap="round"/>`}`;
  }
  const d = topBody(b, category, back);
  const isRegata = category === "regata";
  const neckTrim = isRegata
    ? `<path d="M ${CX - 36},${b.sy - 6} Q ${CX},${b.sy + (back ? 22 : 72)} ${CX + 36},${b.sy - 6}" fill="none" stroke="${c.trim}" stroke-width="7"/>`
    : `<path d="M ${CX - 40},${b.sy - 12} Q ${CX},${b.sy + (back ? 10 : 34)} ${CX + 40},${b.sy - 12}" fill="none" stroke="${c.trim}" stroke-width="8"/>`;
  const art = back
    ? `${text(CX, b.sy + 74, 15, c.print, "PAULO COELHO", 4)}${text(CX, b.sy + 168, 74, c.print, "PCVP", 2)}${text(CX, b.sy + 202, 13, c.print, "VÔLEI DE PRAIA", 4)}`
    : `${rabbit(CX, b.sy + (isRegata ? 150 : 128), isRegata ? 84 : 96, c.logo)}${text(CX, b.sy + (isRegata ? 232 : 218), 30, c.print, "PCVP", 6)}`;
  return `${sleeve(b, category, "l", c)}${sleeve(b, category, "r", c)}
    <path d="${d}" fill="${c.body}"/><path d="${d}" fill="url(#shade)"/>${neckTrim}${art}`;
}

/** Vista lateral: tronco estreitado e uma manga só (placeholder estilizado). */
function garmentSide(b, category, colorId, mirror) {
  const c = COLORS[colorId];
  const flip = mirror ? `translate(600,0) scale(-1,1)` : "";
  let inner;
  if (category === "short") {
    const { t, d } = shortsPath(b);
    inner = `<g transform="translate(${CX},0) scale(0.55,1) translate(${-CX},0)"><path d="${d}" fill="${c.body}"/><path d="${d}" fill="url(#shade)"/>
      <path d="M ${CX - b.W - 6},${t} L ${CX + b.W + 6},${t} L ${CX + b.W + 9},${t + 18} L ${CX - b.W - 9},${t + 18} Z" fill="${c.trim}"/></g>
      <line x1="${CX + 4}" y1="${t + 24}" x2="${CX + 8}" y2="${b.hy + b.legLen - 4}" stroke="${c.trim}" stroke-width="10" stroke-linecap="round"/>`;
  } else {
    const d = topBody(b, category, false);
    const end = category === "manga-media" ? [CX + 14, b.sy + 140] : [CX + 20, b.sy + 372];
    const cuff = lerp(end, [CX + 6, b.sy + 30], 18 / Math.hypot(end[0] - CX - 6, end[1] - b.sy - 30));
    const sl =
      category === "regata"
        ? ""
        : `<polyline points="${pts([CX + 6, b.sy + 30], end)}" stroke="${c.body}" stroke-width="56" fill="none"/>
           <polyline points="${pts([CX + 6, b.sy + 30], end)}" stroke="#000" stroke-opacity=".08" stroke-width="56" fill="none"/>
           <polyline points="${pts(cuff, end)}" stroke="${c.trim}" stroke-width="56" fill="none"/>`;
    inner = `<g transform="translate(${CX},0) scale(0.52,1) translate(${-CX},0)"><path d="${d}" fill="${c.body}"/><path d="${d}" fill="url(#shade)"/></g>
      ${sl}${category === "regata" ? `<line x1="${CX + 8}" y1="${b.sy + 60}" x2="${CX + 6}" y2="${b.hy - 10}" stroke="${c.trim}" stroke-width="5" opacity=".7"/>` : ""}`;
  }
  return `<g transform="${flip}">${inner}</g>`;
}

/* ------------------------------ saída ------------------------------ */

function photoSvg(piece, category, gender, colorId, angle) {
  const b = BODY[gender];
  const isShort = category === "short";
  const cy = isShort ? b.hy + 40 : category === "manga-longa" ? b.sy + 196 : b.sy + 170;
  const k = isShort ? 2.3 : category === "manga-longa" ? 1.5 : 1.62;
  const body =
    angle === "frente" || angle === "costas"
      ? garment(b, category, colorId, angle === "costas")
      : garmentSide(b, category, colorId, angle === "lado-esq");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" width="800" height="1000">
  <defs>${SHADE}<radialGradient id="floor" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>
  <ellipse cx="400" cy="900" rx="230" ry="26" fill="url(#floor)"/>
  <g transform="translate(400,${isShort ? 470 : 480}) scale(${k}) translate(${-CX},${-cy})">${body}</g>
  ${text(400, 970, 18, "#8a8a8a", `FOTO ILUSTRATIVA · ${ANGLE_LABEL[angle]}`, 3)}
</svg>`;
}

function cutoutSvg(category, gender, colorId) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900"><defs>${SHADE}</defs>${garment(BODY[gender], category, colorId, false)}</svg>`;
}

function guideSvg(gender) {
  const b = BODY[gender];
  const m = mannequinSvg(b).replace(/<svg[^>]*>|<\/svg>/g, "").replaceAll('"#000"', '"#d9d9d9"');
  const { t } = shortsPath(b);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900">
  <rect width="600" height="900" fill="#fff"/>${m}
  <g fill="none" stroke-width="2" stroke-dasharray="8 6">
    <rect x="${CX - b.S - 60}" y="${b.sy - 20}" width="${(b.S + 60) * 2}" height="${b.hy - b.sy + 40}" stroke="#ff6600"/>
    <rect x="${CX - b.H - 24}" y="${t - 8}" width="${(b.H + 24) * 2}" height="${b.hy + b.legLen - t + 20}" stroke="#1d4ed8"/>
  </g>
  ${text(300, 30, 16, "#ff6600", "CAMISA: OMBROS NA LINHA Y=" + b.sy, 1)}
  ${text(300, 52, 16, "#1d4ed8", "SHORT: CÓS NA LINHA Y=" + t, 1)}
  <line x1="0" x2="600" y1="${b.sy}" y2="${b.sy}" stroke="#ff6600" stroke-width="1"/>
  <line x1="0" x2="600" y1="${t}" y2="${t}" stroke="#1d4ed8" stroke-width="1"/>
  <line x1="300" x2="300" y1="0" y2="900" stroke="#999" stroke-width="1" stroke-dasharray="4 4"/>
  ${text(300, 890, 14, "#666", `GUIA ${gender.toUpperCase()} · 600×900 · PNG TRANSPARENTE`, 1)}
</svg>`;
}

const png = (svg, file) =>
  sharp(Buffer.from(svg))
    .png({ compressionLevel: 9, palette: true, quality: 92 })
    .toFile(file);

mkdirSync(join(out, "manequim"), { recursive: true });
mkdirSync(join(out, "recortes"), { recursive: true });
const jobs = [];
for (const g of Object.keys(BODY)) {
  writeFileSync(join(out, "manequim", `${g}.svg`), mannequinSvg(BODY[g]) + "\n");
  jobs.push(png(guideSvg(g), join(out, "recortes", `_guia-${g}.png`)));
}
for (const [piece, category, gender, colors] of PIECES) {
  for (const colorId of colors) {
    const dir = join(out, piece, colorId);
    mkdirSync(dir, { recursive: true });
    for (const angle of ANGLES) jobs.push(png(photoSvg(piece, category, gender, colorId, angle), join(dir, `${angle}.png`)));
    jobs.push(png(cutoutSvg(category, gender, colorId), join(out, "recortes", `${piece}-${colorId}.png`)));
  }
}
await Promise.all(jobs);
console.log(`ok: ${jobs.length} PNGs em public/uniformes/`);

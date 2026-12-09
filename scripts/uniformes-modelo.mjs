/**
 * Modelos ilustrados do provador (masculino e feminino), em vetor.
 *
 * Desenhados no MESMO sistema de coordenadas das peças (canvas 600×900):
 * ombros em y = b.sy, quadril em y = b.hy, braços sobre a linha
 * ombro → cotovelo → pulso de `arm()`. Por isso as camisas e os shorts
 * recortados encaixam sem ajuste. Luz principal vindo do alto à esquerda.
 */

const CX = 300;

const SKIN = {
  masculino: { base: "#c58a62", light: "#e3ae86", shade: "#9a6342", deep: "#7a4a30", lip: "#a8644f", blush: "#c97a5e" },
  feminino: { base: "#d9a27c", light: "#f2c7a3", shade: "#b27b58", deep: "#8e5b3e", lip: "#b8605a", blush: "#e08b78" },
};
const HAIR = {
  masculino: { base: "#2a1b12", light: "#4a3324" },
  feminino: { base: "#3b2416", light: "#7a4f32" },
};

const f = (n) => n.toFixed(1);
const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
const sub = (p, q) => [p[0] - q[0], p[1] - q[1]];
const norm = (v) => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};

/** Curva suave (Catmull-Rom → Bézier) passando pelos pontos. */
function smooth(pts, move = true) {
  let d = move ? `M ${f(pts[0][0])},${f(pts[0][1])}` : `L ${f(pts[0][0])},${f(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${f(c1[0])},${f(c1[1])} ${f(c2[0])},${f(c2[1])} ${f(p2[0])},${f(p2[1])}`;
  }
  return d;
}

/** Membro afinando ao longo da linha central (larguras por ponto), pontas arredondadas. */
function limb(center, widths) {
  const L = [];
  const R = [];
  center.forEach((p, i) => {
    const prev = center[i - 1] ?? p;
    const next = center[i + 1] ?? p;
    const t = norm(sub(next, prev));
    const n = [-t[1], t[0]];
    L.push(add(p, n, widths[i] / 2));
    R.push(add(p, n, -widths[i] / 2));
  });
  const last = center.length - 1;
  const tEnd = norm(sub(center[last], center[last - 1]));
  const tStart = norm(sub(center[1], center[0]));
  const capEnd = add(center[last], tEnd, widths[last] * 0.55);
  const capStart = add(center[0], tStart, -widths[0] * 0.45);
  return `${smooth(L)} Q ${f(capEnd[0])},${f(capEnd[1])} ${f(R[last][0])},${f(R[last][1])} ${smooth(R.slice().reverse(), false).replace(/^L [^C]+/, "")} Q ${f(capStart[0])},${f(capStart[1])} ${f(L[0][0])},${f(L[0][1])} Z`;
}

function defs(g) {
  const s = SKIN[g];
  const h = HAIR[g];
  return `<defs>
    <linearGradient id="skinH" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${s.shade}"/><stop offset=".32" stop-color="${s.light}"/>
      <stop offset=".62" stop-color="${s.base}"/><stop offset="1" stop-color="${s.deep}"/>
    </linearGradient>
    <linearGradient id="skinHr" x1="1" x2="0" y1="0" y2="0">
      <stop offset="0" stop-color="${s.deep}"/><stop offset=".3" stop-color="${s.base}"/>
      <stop offset=".62" stop-color="${s.light}"/><stop offset="1" stop-color="${s.shade}"/>
    </linearGradient>
    <linearGradient id="skinV" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="${s.deep}"/><stop offset=".35" stop-color="${s.base}"/><stop offset="1" stop-color="${s.shade}"/>
    </linearGradient>
    <radialGradient id="face" cx=".42" cy=".38" r=".7">
      <stop offset="0" stop-color="${s.light}"/><stop offset=".55" stop-color="${s.base}"/><stop offset="1" stop-color="${s.shade}"/>
    </radialGradient>
    <radialGradient id="torso" cx=".4" cy=".25" r=".85">
      <stop offset="0" stop-color="${s.light}"/><stop offset=".5" stop-color="${s.base}"/><stop offset="1" stop-color="${s.shade}"/>
    </radialGradient>
    <linearGradient id="hair" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="${h.light}"/><stop offset=".45" stop-color="${h.base}"/><stop offset="1" stop-color="${h.base}"/>
    </linearGradient>
    <radialGradient id="ground" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="blush" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="${s.blush}" stop-opacity=".45"/><stop offset="1" stop-color="${s.blush}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="neckShadow" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="${s.deep}" stop-opacity=".6"/><stop offset=".35" stop-color="${s.deep}" stop-opacity="0"/>
    </linearGradient>
  </defs>`;
}

function face(g) {
  const s = SKIN[g];
  const fem = g === "feminino";
  const eye = (x, side) => {
    const o = side * 1;
    return `<path d="M ${x - 10},101 Q ${x},${fem ? 93.5 : 95} ${x + 10},101 Q ${x},${fem ? 106 : 105.5} ${x - 10},101 Z" fill="#f4ede6"/>
      <circle cx="${x + o * 0.6}" cy="100.6" r="4.4" fill="#4a2f1f"/><circle cx="${x + o * 0.6}" cy="100.6" r="2.2" fill="#140c08"/>
      <circle cx="${x + o * 0.6 - 1.4}" cy="99.2" r="1.1" fill="#fff" opacity=".9"/>
      <path d="M ${x - 11},101 Q ${x},${fem ? 92 : 93.5} ${x + 11},${fem ? 100 : 101}" fill="none" stroke="#2a1810" stroke-width="${fem ? 2.4 : 1.8}" stroke-linecap="round"/>
      ${fem ? `<path d="M ${x + side * 10.5},${100} q ${side * 3},-1 ${side * 5},-4.5" stroke="#2a1810" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : ""}
      <path d="M ${x - 8},106 Q ${x},108.5 ${x + 8},106" fill="none" stroke="${s.shade}" stroke-width="1" opacity=".7"/>`;
  };
  const brow = (x, side) =>
    fem
      ? `<path d="M ${x - side * 11},88 Q ${x - side * 2},82 ${x + side * 11},86" fill="none" stroke="#3b2416" stroke-width="2.6" stroke-linecap="round"/>`
      : `<path d="M ${x - side * 12},89 Q ${x - side * 2},84 ${x + side * 12},88" fill="none" stroke="#2a1b12" stroke-width="4" stroke-linecap="round"/>`;
  const lips = fem
    ? `<path d="M 289,134 Q 295,130 300,132 Q 305,130 311,134 Q 300,137 289,134 Z" fill="${s.lip}"/>
       <path d="M 289,134 Q 300,144 311,134 Q 300,138 289,134 Z" fill="${s.lip}" opacity=".85"/>
       <path d="M 294,139.5 Q 300,141 306,139.5" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" fill="none"/>`
    : `<path d="M 290,135 Q 300,132 310,135 Q 300,139 290,135 Z" fill="${s.lip}"/>
       <path d="M 291,135.5 Q 300,142 309,135.5" fill="none" stroke="${s.deep}" stroke-width="1.2" opacity=".6"/>`;
  return `${brow(285, -1)}${brow(315, 1)}${eye(285, -1)}${eye(315, 1)}
    <path d="M 302,104 C 303,112 306,118 305,122 C 303,125 297,125 295,123" fill="none" stroke="${s.deep}" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="300" cy="121" rx="7" ry="3.2" fill="${s.shade}" opacity=".45"/>
    <path d="M 301,104 L 301,118" stroke="${s.light}" stroke-width="2.6" stroke-linecap="round" opacity=".6"/>
    ${lips}
    <ellipse cx="276" cy="120" rx="12" ry="8" fill="url(#blush)"/><ellipse cx="324" cy="120" rx="12" ry="8" fill="url(#blush)"/>`;
}

function head(g) {
  const s = SKIN[g];
  const fem = g === "feminino";
  const shape = fem
    ? "M 300,46 C 325,46 340,64 340,93 C 340,113 335,127 326,138 C 318,148 309,154 300,155 C 291,154 282,148 274,138 C 265,127 260,113 260,93 C 260,64 275,46 300,46 Z"
    : "M 300,43 C 327,43 344,61 344,93 C 344,113 339,129 329,141 C 321,151 311,157 300,158 C 289,157 279,151 271,141 C 261,129 256,113 256,93 C 256,61 273,43 300,43 Z";
  const ears = fem
    ? `<ellipse cx="260" cy="103" rx="6.5" ry="12" fill="${s.shade}"/><ellipse cx="340" cy="103" rx="6.5" ry="12" fill="${s.base}"/>
       <circle cx="261" cy="116" r="2.6" fill="#f3d08a"/><circle cx="339" cy="116" r="2.6" fill="#f3d08a"/>`
    : `<ellipse cx="256" cy="103" rx="7.5" ry="13.5" fill="${s.shade}"/><ellipse cx="344" cy="103" rx="7.5" ry="13.5" fill="${s.base}"/>`;
  const hairBack = fem
    ? // coque alto + mechas atrás das orelhas
      `<path d="M 262,104 C 254,70 270,40 300,40 C 330,40 346,70 338,104 C 338,120 336,132 332,140 C 336,118 334,96 326,84 L 274,84 C 266,96 264,118 268,140 C 264,132 262,120 262,104 Z" fill="url(#hair)"/>
       <ellipse cx="300" cy="30" rx="25" ry="20" fill="url(#hair)"/>
       <path d="M 280,26 Q 300,16 320,26" stroke="${HAIR.feminino.light}" stroke-width="2" fill="none" opacity=".7"/>
       <rect x="286" y="44" width="28" height="7" rx="3.5" fill="#ff6600"/>`
    : "";
  const hairFront = fem
    ? `<path d="M 260,98 C 256,62 274,42 300,42 C 326,42 344,62 340,98 C 337,82 330,70 318,63 C 312,72 296,77 280,74 C 270,80 263,88 260,98 Z" fill="url(#hair)"/>
       <path d="M 300,43 C 297,52 294,60 290,66" stroke="${HAIR.feminino.base}" stroke-width="1.6" fill="none" opacity=".8"/>
       <path d="M 272,60 C 284,52 300,50 316,54" stroke="${HAIR.feminino.light}" stroke-width="1.6" fill="none" opacity=".55"/>`
    : `<path d="M 256,96 C 251,58 270,34 302,34 C 334,34 351,58 345,96 C 342,80 337,68 328,62 C 312,68 288,68 272,61 C 263,70 258,82 256,96 Z" fill="url(#hair)"/>
       <path d="M 262,70 C 280,52 318,48 340,66" stroke="${HAIR.masculino.light}" stroke-width="2" fill="none" opacity=".6"/>
       <path d="M 259,94 L 260,106 M 341,94 L 340,106" stroke="${HAIR.masculino.base}" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>`;
  return `${hairBack}${ears}<path d="${shape}" fill="url(#face)"/>
    <path d="${shape}" fill="none" stroke="${s.deep}" stroke-opacity=".35" stroke-width="1.2"/>
    ${face(g)}${hairFront}`;
}

/**
 * Modelo completo. `arm(b, side)` vem do gerador (mesma linha das mangas).
 */
export function modelSvg(g, b, arm) {
  const s = SKIN[g];
  const fem = g === "feminino";
  const { S, W, H, sy, wy, hy, neck } = b;

  // tronco (aparece no decote, nas cavas da regata e nos ombros)
  const torso = `M ${CX - neck - 1},${sy - 34}
    C ${CX - neck - 8},${sy - 14} ${CX - S + 34},${sy - 12} ${CX - S + 10},${sy - 2}
    C ${CX - S - 6},${sy + 4} ${CX - S - 8},${sy + 34} ${CX - S - 2},${sy + 62}
    C ${CX - S + 4},${sy + 78} ${CX - S + 12},${sy + 84} ${CX - S + 18},${sy + 92}
    C ${CX - S + 22},${sy + 140} ${CX - W - 6},${wy - 50} ${CX - W},${wy}
    C ${CX - W - 4},${wy + 30} ${CX - H - 6},${hy - 30} ${CX - H},${hy + 10}
    L ${CX - H + 10},${hy + 54} L ${CX + H - 10},${hy + 54} L ${CX + H},${hy + 10}
    C ${CX + H + 6},${hy - 30} ${CX + W + 4},${wy + 30} ${CX + W},${wy}
    C ${CX + W + 6},${wy - 50} ${CX + S - 22},${sy + 140} ${CX + S - 18},${sy + 92}
    C ${CX + S - 12},${sy + 84} ${CX + S - 4},${sy + 78} ${CX + S + 2},${sy + 62}
    C ${CX + S + 8},${sy + 34} ${CX + S + 6},${sy + 4} ${CX + S - 10},${sy - 2}
    C ${CX + S - 34},${sy - 12} ${CX + neck + 8},${sy - 14} ${CX + neck + 1},${sy - 34}
    Q ${CX},${sy - 22} ${CX - neck - 1},${sy - 34} Z`;

  const neckPath = `M ${CX - neck},${128} C ${CX - neck + 2},${158} ${CX - neck},${sy - 36} ${CX - neck - 12},${sy - 14}
    L ${CX + neck + 12},${sy - 14} C ${CX + neck},${sy - 36} ${CX + neck - 2},${158} ${CX + neck},${128} Z`;

  // braços e mãos sobre a linha das mangas
  const armEl = (side) => {
    const { A, E, Wr } = arm(b, side);
    const k = fem ? 0.84 : 1;
    const up = norm(sub(E, A));
    const fo = norm(sub(Wr, E));
    const c = [add(A, up, 4), add(A, up, 40), add(A, up, 100), E, add(E, fo, 60), add(E, fo, 130), Wr];
    const w = [44, 44, 40, 30, 33, 27, 22].map((x) => x * k);
    const hand = [Wr, add(Wr, fo, 16), add(Wr, fo, 34), add(Wr, fo, 46)];
    const hw = [21, 27, 24, 12].map((x) => x * (fem ? 0.9 : 1));
    const inner = side === "l" ? 1 : -1; // lado do polegar (para o corpo)
    const thumbBase = add(add(Wr, fo, 10), [inner * 9, 0]);
    const thumb = [thumbBase, add(thumbBase, [inner * 6, 12]), add(thumbBase, [inner * 6, 24])];
    const grad = side === "l" ? "url(#skinH)" : "url(#skinHr)";
    const tip = add(Wr, fo, 40);
    const elbow = add(E, [side === "l" ? 6 : -6, 0]);
    return `<path d="${limb(c, w)}" fill="${grad}"/>
      <path d="${limb(c, w)}" fill="none" stroke="${s.deep}" stroke-opacity=".3" stroke-width="1.2"/>
      ${fem ? "" : `<path d="M ${f(add(A, up, 40)[0] + inner * 10)},${f(add(A, up, 40)[1])} q ${-inner * 4},30 ${-inner * 2},52" stroke="${s.shade}" stroke-width="2" fill="none" opacity=".5"/>`}
      <path d="M ${f(elbow[0] - 6)},${f(elbow[1])} q 6,4 12,0" stroke="${s.deep}" stroke-width="1.4" fill="none" opacity=".45"/>
      <path d="${limb(thumb, [11, 10, 7])}" fill="${s.shade}"/>
      <path d="${limb(hand, hw)}" fill="${grad}"/>
      <path d="M ${f(tip[0] - 7)},${f(tip[1] - 4)} l 1,8 M ${f(tip[0])},${f(tip[1] - 3)} l 0,9 M ${f(tip[0] + 7)},${f(tip[1] - 4)} l -1,8" stroke="${s.deep}" stroke-width="1.1" stroke-linecap="round" opacity=".5"/>`;
  };

  // pernas e pés descalços (areia)
  const legEl = (side) => {
    const sx = side === "l" ? -1 : 1;
    const k = fem ? 1.02 : 1;
    const c = [
      [CX + sx * 46, hy + 10],
      [CX + sx * 49, hy + 90],
      [CX + sx * 52, hy + 192],
      [CX + sx * 53, hy + 250],
      [CX + sx * 54, 812],
      [CX + sx * 55, 850],
    ];
    const w = (fem ? [84, 74, 46, 50, 34, 27] : [82, 72, 50, 56, 36, 29]).map((x) => x * k);
    const ankle = [CX + sx * 55, 850];
    const foot = [ankle, [ankle[0] + sx * 4, 866], [ankle[0] + sx * 8, 884]];
    const grad = side === "l" ? "url(#skinH)" : "url(#skinHr)";
    const knee = [CX + sx * 52, hy + 194];
    return `<path d="${limb(c, w)}" fill="${grad}"/>
      <path d="${limb(c, w)}" fill="none" stroke="${s.deep}" stroke-opacity=".3" stroke-width="1.2"/>
      <path d="M ${knee[0] - 12},${knee[1] - 6} q 12,-10 24,0 M ${knee[0] - 9},${knee[1] + 12} q 9,6 18,0" stroke="${s.deep}" stroke-width="1.5" fill="none" opacity=".4"/>
      <ellipse cx="${knee[0] - sx * 3}" cy="${knee[1] + 2}" rx="8" ry="10" fill="${s.light}" opacity=".35"/>
      <path d="M ${CX + sx * (fem ? 68 : 70)},${hy + 214} q ${sx * 5},28 ${-sx * 1},62" stroke="${s.shade}" stroke-width="2" fill="none" opacity=".4"/>
      <path d="${limb(foot, [30, 38, 34])}" fill="${s.base}"/>
      <path d="M ${ankle[0] + sx * 8 - 12},888 l 2,4 M ${ankle[0] + sx * 8 - 4},889 l 0,5 M ${ankle[0] + sx * 8 + 4},889 l 0,5 M ${ankle[0] + sx * 8 + 11},888 l -1,4" stroke="${s.deep}" stroke-width="1.2" stroke-linecap="round" opacity=".5"/>
      <circle cx="${ankle[0] - sx * 12}" cy="${ankle[1] - 4}" r="2.5" fill="${s.shade}" opacity=".5"/>`;
  };

  // detalhes do peito/clavículas (aparecem no decote)
  const chest = fem
    ? `<path d="M ${CX - 48},${sy - 2} Q ${CX - 22},${sy + 8} ${CX - 6},${sy + 2} M ${CX + 48},${sy - 2} Q ${CX + 22},${sy + 8} ${CX + 6},${sy + 2}" stroke="${s.shade}" stroke-width="2" fill="none" opacity=".55"/>
       <path d="M ${CX - 40},${sy + 54} Q ${CX - 20},${sy + 72} ${CX},${sy + 60} Q ${CX + 20},${sy + 72} ${CX + 40},${sy + 54}" stroke="${s.deep}" stroke-width="2" fill="none" opacity=".3"/>`
    : `<path d="M ${CX - 62},${sy - 4} Q ${CX - 30},${sy + 10} ${CX - 8},${sy + 2} M ${CX + 62},${sy - 4} Q ${CX + 30},${sy + 10} ${CX + 8},${sy + 2}" stroke="${s.shade}" stroke-width="2.4" fill="none" opacity=".6"/>
       <path d="M ${CX - 70},${sy + 66} Q ${CX - 34},${sy + 82} ${CX - 2},${sy + 66} M ${CX + 70},${sy + 66} Q ${CX + 34},${sy + 82} ${CX + 2},${sy + 66}" stroke="${s.deep}" stroke-width="2.2" fill="none" opacity=".35"/>
       <path d="M ${CX},${sy + 10} L ${CX},${sy + 64}" stroke="${s.shade}" stroke-width="2" opacity=".35"/>`;

  // deltoides (luz no ombro)
  const delts = `<ellipse cx="${CX - S + 2}" cy="${sy + 26}" rx="${fem ? 10 : 14}" ry="${fem ? 16 : 22}" fill="${s.light}" opacity=".3"/>
    <path d="M ${CX - S + 14},${sy + 52} q 4,20 2,38 M ${CX + S - 14},${sy + 52} q -4,20 -2,38" stroke="${s.deep}" stroke-width="1.6" fill="none" opacity=".35"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900">
  ${defs(g)}
  <ellipse cx="300" cy="890" rx="150" ry="12" fill="url(#ground)"/>
  ${legEl("l")}${legEl("r")}
  ${armEl("l")}${armEl("r")}
  <path d="${neckPath}" fill="url(#skinV)"/>
  <path d="${neckPath}" fill="url(#neckShadow)"/>
  <path d="${torso}" fill="url(#torso)"/>
  <path d="${torso}" fill="none" stroke="${s.deep}" stroke-opacity=".3" stroke-width="1.2"/>
  ${chest}${delts}
  ${fem ? "" : `<path d="M ${CX - 14},150 Q ${CX - 4},${sy - 30} ${CX - 2},${sy - 18} M ${CX + 14},150 Q ${CX + 4},${sy - 30} ${CX + 2},${sy - 18}" stroke="${s.shade}" stroke-width="1.6" fill="none" opacity=".5"/>`}
  ${head(g)}
</svg>`;
}

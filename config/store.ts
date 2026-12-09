/**
 * Catálogo da Loja PCVP (uniformes oficiais).
 *
 * Hoje é uma vitrine: "Comprar" leva a um link externo (WhatsApp com a peça,
 * o gênero, a cor e o tamanho já escritos, ou a `externalBuyUrl` da peça).
 * A seleção (peça + cor + tamanho) já vira um `OrderLine`, então um checkout
 * próprio no futuro só precisa trocar `checkoutUrl()` por uma chamada de
 * carrinho/pagamento, sem mexer nas telas.
 *
 * Os dados são tipados e serializáveis (JSON puro) para migrar para o
 * Supabase/admin depois: `lib/store.ts` é o único lugar que lê este arquivo.
 *
 * Fotos: `public/uniformes/<slug>/<cor>/{frente,lado-dir,costas,lado-esq}.png`
 * e recortes do provador em `public/uniformes/recortes/<slug>-<cor>.png`
 * (veja `public/uniformes/README.md`). Basta substituir os arquivos.
 */

export type Category = "regata" | "manga-media" | "manga-longa" | "short";
export type Gender = "masculino" | "feminino" | "unissex";
export type Size = "PP" | "P" | "M" | "G" | "GG";
export type AngleKey = "frente" | "lado-dir" | "costas" | "lado-esq";

export type ProductAngle = { key: AngleKey; label: string; src: string };

export type ProductVariant = {
  id: string;
  /** Nome exibido e enviado no pedido (ex.: "Laranja oficial"). */
  name: string;
  /** Cor da bolinha do seletor (CSS). `swatchAccent` = detalhe/viés. */
  swatch: string;
  swatchAccent?: string;
  /** Fotos dos ângulos, na ordem do giro (frente → lado → costas → lado). */
  angles: ProductAngle[];
  /** PNG recortado (2:3, 1200×1800 ou 600×900, fundo transparente) alinhado ao modelo do provador. */
  cutoutImage: string;
  /** Fotos reais (true) ou placeholders ilustrativos (false): define o aviso "Prévia ilustrativa". */
  photo: boolean;
  inStock: boolean;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: Category;
  gender: Gender;
  description: string;
  /** Preço em reais. Sem preço, a loja mostra "Sob consulta". */
  price?: number;
  sizes: Size[];
  variants: ProductVariant[];
  /** Ângulos e recorte da cor padrão (a 1ª variante). */
  angles: ProductAngle[];
  cutoutImage: string;
  /**
   * Link de compra/pedido da peça. Padrão: WhatsApp da loja. Pode ser trocado
   * por uma loja externa ou formulário; `{mensagem}` no link vira o texto do
   * pedido (peça, gênero, cor e tamanho), já codificado para URL.
   */
  externalBuyUrl: string;
  inStock: boolean;
};

/** Uma linha de pedido: o que o carrinho/checkout nativo vai receber no futuro. */
export type OrderLine = { product: Product; variant: ProductVariant; size: Size; quantity: number };

export const SIZES: Size[] = ["PP", "P", "M", "G", "GG"];

export const CATEGORY_LABEL: Record<Category, string> = {
  regata: "Regata",
  "manga-media": "Manga Média",
  "manga-longa": "Manga Longa",
  short: "Short",
};

export const GENDER_LABEL: Record<Gender, string> = { masculino: "Masculino", feminino: "Feminino", unissex: "Unissex" };

export const ANGLE_LABEL: Record<AngleKey, string> = {
  frente: "Frente",
  "lado-dir": "Lado direito",
  costas: "Costas",
  "lado-esq": "Lado esquerdo",
};
const ANGLE_ORDER: AngleKey[] = ["frente", "lado-dir", "costas", "lado-esq"];

export const storeConfig = {
  eyebrow: "Loja oficial",
  title: "Vista o",
  accent: "PCVP",
  description:
    "Uniformes oficiais do Paulo Coelho Vôlei de Praia, feitos para a areia. Escolha a peça, gire para ver de todos os lados e monte o seu conjunto.",
  /** WhatsApp que recebe os pedidos (só dígitos, com DDI e DDD). */
  whatsapp: "5565999826809",
  /** "external": pedido por link. Futuro: "native" (carrinho + pagamento no site). */
  checkout: "external" as "external" | "native",
  note: "Peças sem foto real aparecem como prévia ilustrativa. Produção sob encomenda: confirmamos valor, prazo e entrega pelo WhatsApp.",
};

/* -------------------------------------------------------------------------- */
/*                                   catálogo                                 */
/* -------------------------------------------------------------------------- */

/** Link padrão de pedido: WhatsApp da loja com a mensagem pronta. */
const WHATSAPP_ORDER_URL = `https://wa.me/${storeConfig.whatsapp}?text={mensagem}`;

const COLORS = {
  laranja: { name: "Laranja oficial", swatch: "#ff6600", swatchAccent: "#141414" },
  preto: { name: "Preto", swatch: "#161616", swatchAccent: "#ff6600" },
} as const;
type ColorId = keyof typeof COLORS;

/**
 * `photoAngles`: a cor tem FOTOS REAIS só destes ângulos (ex.: frente e costas).
 * Sem ele, usa os 4 placeholders ilustrativos.
 */
function variant(slug: string, color: ColorId, inStock = true, photoAngles?: AngleKey[]): ProductVariant {
  const base = `/uniformes/${slug}/${color}`;
  const keys = photoAngles ?? ANGLE_ORDER;
  return {
    id: color,
    ...COLORS[color],
    angles: keys.map((key) => ({ key, label: ANGLE_LABEL[key], src: `${base}/${key}.png` })),
    cutoutImage: `/uniformes/recortes/${slug}-${color}.png`,
    photo: Boolean(photoAngles),
    inStock,
  };
}

function product(
  p: Omit<Product, "id" | "angles" | "cutoutImage" | "variants" | "sizes" | "inStock" | "externalBuyUrl"> & {
    colors: ColorId[];
    /** Cores esgotadas no momento. */
    soldOut?: ColorId[];
    /** Cores com fotos reais e quais ângulos existem (ex.: `{ laranja: ["frente", "costas"] }`). */
    photos?: Partial<Record<ColorId, AngleKey[]>>;
    sizes?: Size[];
    externalBuyUrl?: string;
  },
): Product {
  const { colors, soldOut = [], photos = {}, sizes = SIZES, externalBuyUrl = WHATSAPP_ORDER_URL, ...rest } = p;
  const variants = colors.map((c) => variant(p.slug, c, !soldOut.includes(c), photos[c]));
  return {
    id: p.slug,
    ...rest,
    sizes,
    variants,
    externalBuyUrl,
    angles: variants[0].angles,
    cutoutImage: variants[0].cutoutImage,
    inStock: variants.some((v) => v.inStock),
  };
}

export const products: Product[] = [
  product({
    slug: "regata-masculina",
    name: "Camisa Regata Masculina",
    category: "regata",
    gender: "masculino",
    description: "Cava ampla para liberdade total no ataque e no bloqueio. Tecido leve com proteção UV.",
    colors: ["laranja", "preto"],
    photos: { laranja: ["frente", "costas"] },
  }),
  product({
    slug: "regata-feminina",
    name: "Camisa Regata Feminina",
    category: "regata",
    gender: "feminino",
    description: "Modelagem acinturada e cava nadador: não sai do lugar no mergulho.",
    colors: ["laranja", "preto"],
  }),
  product({
    slug: "manga-media-masculina",
    name: "Camisa Manga Média Masculina",
    category: "manga-media",
    gender: "masculino",
    description: "Manga até o meio do braço: protege do sol sem travar o movimento.",
    colors: ["laranja", "preto"],
    photos: { laranja: ["frente", "costas"] },
  }),
  product({
    slug: "manga-media-feminina",
    name: "Camisa Manga Média Feminina",
    category: "manga-media",
    gender: "feminino",
    description: "Caimento ajustado e manga média, ideal para treinos de sol forte.",
    colors: ["laranja", "preto"],
  }),
  product({
    slug: "manga-longa-masculina",
    name: "Camisa Manga Longa Masculina",
    category: "manga-longa",
    gender: "masculino",
    description: "Proteção UV completa para treinos longos e torneios ao meio-dia.",
    colors: ["laranja", "preto"],
  }),
  product({
    slug: "manga-longa-feminina",
    name: "Camisa Manga Longa Feminina",
    category: "manga-longa",
    gender: "feminino",
    description: "Manga longa com punho em contraste e tecido respirável.",
    colors: ["laranja", "preto"],
  }),
  product({
    slug: "short-masculino",
    name: "Short Masculino",
    category: "short",
    gender: "masculino",
    description: "Cós com cordão, secagem rápida e faixas laterais na cor da marca.",
    colors: ["preto", "laranja"],
    photos: { preto: ["frente", "costas"] },
  }),
  product({
    slug: "short-feminino",
    name: "Short Feminino",
    category: "short",
    gender: "feminino",
    description: "Comprimento curto, cós firme e tecido que não marca na areia.",
    colors: ["preto", "laranja"],
  }),
];

/* -------------------------------------------------------------------------- */
/*                                    pedido                                  */
/* -------------------------------------------------------------------------- */

const lineText = (l: OrderLine) => {
  // o gênero vai no texto só se o nome da peça ainda não disser ("Short Masculino" já diz)
  const g = GENDER_LABEL[l.product.gender];
  const name = l.product.name.toLowerCase().includes(g.slice(0, -1).toLowerCase()) ? l.product.name : `${l.product.name} (${g})`;
  return `• ${name}: cor ${l.variant.name}, tamanho ${l.size}${l.quantity > 1 ? `, ${l.quantity} un.` : ""}`;
};

/** Texto do pedido enviado ao WhatsApp. */
export function orderMessage(lines: OrderLine[]) {
  const head = lines.length > 1 ? "Olá! Vim pela loja do site do PCVP e quero garantir este conjunto:" : "Olá! Vim pela loja do site do PCVP e quero pedir:";
  return [head, ...lines.map(lineText), "", "Pode me passar valor, prazo e forma de entrega?"].join("\n");
}

/**
 * Para onde o botão de compra leva. Hoje (`checkout: "external"`): a peça
 * sozinha usa a própria `externalBuyUrl`; um conjunto vai para o WhatsApp
 * da loja com todas as peças na mesma mensagem. No checkout nativo, esta
 * função passa a criar o carrinho e devolver a URL do pagamento.
 */
export function checkoutUrl(lines: OrderLine[]) {
  const msg = encodeURIComponent(orderMessage(lines));
  const url = lines.length === 1 ? lines[0].product.externalBuyUrl : WHATSAPP_ORDER_URL;
  return url.replace("{mensagem}", msg);
}

/* -------------------------------------------------------------------------- */
/*                         looks reais (provador)                             */
/* -------------------------------------------------------------------------- */

/** Trecho vertical (frações da altura da foto, 0 = topo, 1 = base) enquadrado em cada modo. */
export type FrameRegion = [top: number, bottom: number];

/**
 * Foto real de corpo inteiro de uma combinação. Quando o provador monta
 * exatamente esta combinação, mostra a foto (frente/costas) no lugar do
 * modelo ilustrado. Fotos: `public/uniformes/looks/<id>-{frente,costas}.png`
 * (1200×1800, padronizadas por `scripts/uniformes-fotos.py`).
 */
export type Look = {
  id: string;
  gender: Exclude<Gender, "unissex">;
  top: { slug: string; color: string };
  short: { slug: string; color: string };
  frente: string;
  costas: string;
  /** "Só Camisa": da cabeça até a barra; "Só Short": da cintura aos pés. */
  framing: { camisa: FrameRegion; short: FrameRegion };
};

function look(id: string, gender: Look["gender"], top: Look["top"], short: Look["short"], framing: Look["framing"]): Look {
  return { id, gender, top, short, framing, frente: `/uniformes/looks/${id}-frente.png`, costas: `/uniformes/looks/${id}-costas.png` };
}

export const looks: Look[] = [
  look(
    "masculino-regata-laranja-short-preto",
    "masculino",
    { slug: "regata-masculina", color: "laranja" },
    { slug: "short-masculino", color: "preto" },
    { camisa: [0.02, 0.64], short: [0.52, 0.985] },
  ),
  look(
    "masculino-manga-media-laranja-short-preto",
    "masculino",
    { slug: "manga-media-masculina", color: "laranja" },
    { slug: "short-masculino", color: "preto" },
    { camisa: [0.02, 0.64], short: [0.52, 0.985] },
  ),
];

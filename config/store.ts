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
 * Fotos: `public/uniformes/<pasta>/<cor>/<ângulo>.png` (pasta = `dir` da peça ou o slug). Quais cores têm foto
 * real (e em quais ângulos) fica em `config/uniformes-fotos.json`, atualizado
 * pelos scripts `scripts/uniformes-fotos.py` e `scripts/uniformes-dividir.py`.
 * Campanhas (fotos de atletas): `public/uniformes/campanhas/<id>.jpg`.
 * Veja `public/uniformes/README.md`.
 */

import fotosReais from "./uniformes-fotos.json";

export type Category = "regata" | "manga-media" | "manga-longa" | "polo" | "moletom" | "short" | "acessorio";
export type Gender = "masculino" | "feminino" | "unissex";
export type Size = "PP" | "P" | "M" | "G" | "GG" | "Único";
/**
 * Ângulos do giro. Fotos reais: frente → diagonal → lateral → costas →
 * diagonal-2 (acessórios: frente → cima). Placeholders ilustrativos: frente →
 * lado-dir → costas → lado-esq.
 */
export type AngleKey = "frente" | "diagonal" | "lateral" | "costas" | "diagonal-2" | "cima" | "lado-dir" | "lado-esq";

export type ProductAngle = { key: AngleKey; label: string; src: string };

export type ProductVariant = {
  /** Subpasta das fotos (ex.: "laranja", "laranja-modelo2"). */
  id: string;
  /** Cor do filtro da vitrine: dois modelos laranja entram no mesmo filtro "Laranja". */
  color: ColorId;
  /** Nome exibido e enviado no pedido (ex.: "Laranja oficial"). */
  name: string;
  /** Cor da bolinha do seletor (CSS). `swatchAccent` = detalhe/viés. */
  swatch: string;
  swatchAccent?: string;
  /** Fotos dos ângulos, na ordem do giro (frente → diagonal → lateral → costas → diagonal 2). */
  angles: ProductAngle[];
  /** Close de detalhe (ex.: estampa do peito), fora do giro. Arquivo `detalhe.png`. */
  detail?: string;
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
  /** Ângulos da cor padrão (a 1ª variante). */
  angles: ProductAngle[];
  /**
   * Link de compra/pedido da peça. Padrão: WhatsApp da loja. Pode ser trocado
   * por uma loja externa ou formulário; `{mensagem}` no link vira o texto do
   * pedido (peça, gênero, cor e tamanho), já codificado para URL.
   */
  externalBuyUrl: string;
  inStock: boolean;
  /** Selo do card (ex.: "Novo"). */
  badge?: string;
};

/** Uma linha de pedido: o que o carrinho/checkout nativo vai receber no futuro. */
export type OrderLine = { product: Product; variant: ProductVariant; size: Size; quantity: number };

export const SIZES: Size[] = ["PP", "P", "M", "G", "GG"];

export const CATEGORY_LABEL: Record<Category, string> = {
  regata: "Regata",
  "manga-media": "Manga Média",
  "manga-longa": "Manga Longa",
  polo: "Polo",
  moletom: "Moletom",
  short: "Short",
  acessorio: "Acessórios",
};

export const GENDER_LABEL: Record<Gender, string> = { masculino: "Masculino", feminino: "Feminino", unissex: "Unissex" };

export const ANGLE_LABEL: Record<AngleKey, string> = {
  frente: "Frente",
  diagonal: "Diagonal",
  lateral: "Lateral",
  costas: "Costas",
  "diagonal-2": "Diagonal 2",
  cima: "Vista de cima",
  "lado-dir": "Lado direito",
  "lado-esq": "Lado esquerdo",
};
const ANGLE_ORDER: AngleKey[] = ["frente", "lado-dir", "costas", "lado-esq"];

export const storeConfig = {
  eyebrow: "Loja oficial",
  title: "Vista o",
  accent: "PCVP",
  description:
    "Uniformes oficiais do Paulo Coelho Vôlei de Praia, feitos para a areia. Escolha a peça, gire em 360° para ver de todos os lados e peça pelo WhatsApp.",
  /** WhatsApp que recebe os pedidos (só dígitos, com DDI e DDD). */
  whatsapp: "5565999826809",
  /** "external": pedido por link. Futuro: "native" (carrinho + pagamento no site). */
  checkout: "external" as "external" | "native",
  note: "Todas as peças são produzidas sob encomenda. Valor, prazo e forma de entrega são confirmados pelo WhatsApp. Cores ainda sem fotografia aparecem como prévia ilustrativa.",
  /** Faixa de vantagens abaixo do banner. */
  perks: ["Proteção UV", "Secagem rápida", "Produção sob encomenda", "Pedido direto no WhatsApp", "Tamanhos PP ao GG", "Uniforme oficial PCVP"],
};

/* -------------------------------------------------------------------------- */
/*                                   catálogo                                 */
/* -------------------------------------------------------------------------- */

/** Link padrão de pedido: WhatsApp da loja com a mensagem pronta. */
const WHATSAPP_ORDER_URL = `https://wa.me/${storeConfig.whatsapp}?text={mensagem}`;

/** Cores da loja. O id é o nome da subpasta das fotos (`<slug>/<cor>/`). */
export const COLORS = {
  laranja: { name: "Laranja oficial", swatch: "#ff6600", swatchAccent: "#141414" },
  preto: { name: "Preto", swatch: "#161616", swatchAccent: "#ff6600" },
  branco: { name: "Branco", swatch: "#f4f4f2", swatchAccent: "#ff6600" },
} as const;
export type ColorId = keyof typeof COLORS;
export const COLOR_LABEL: Record<ColorId, string> = { laranja: "Laranja", preto: "Preto", branco: "Branco" };

/** Fotos reais de uma cor: ângulos do giro (na ordem), close de detalhe e extensão dos arquivos. */
export type PhotoSet = { angles: AngleKey[]; detail?: boolean; ext?: "png" | "jpg" };
const PHOTOS = fotosReais as Record<string, PhotoSet>;

/**
 * Modelo extra numa cor que a peça já tem (ex.: segunda regata laranja): pasta
 * própria, nome e bolinha próprios, mas entra no filtro da cor `color`.
 */
export type VariantSpec = { id: string; color: ColorId; name: string; swatch?: string; swatchAccent?: string };

/** Sem foto real em `uniformes-fotos.json`, a cor usa os 4 placeholders ilustrativos. */
function variant(dir: string, spec: ColorId | VariantSpec, inStock = true): ProductVariant {
  const { id, color, ...look } = typeof spec === "string" ? { id: spec, color: spec } : spec;
  const base = `/uniformes/${dir}/${id}`;
  const photos = PHOTOS[`${dir}/${id}`];
  const ext = photos?.ext ?? "png";
  const keys = photos?.angles ?? ANGLE_ORDER;
  return {
    id,
    color,
    ...COLORS[color],
    ...look,
    angles: keys.map((key) => ({ key, label: ANGLE_LABEL[key], src: `${base}/${key}.${photos ? ext : "png"}` })),
    detail: photos?.detail ? `${base}/detalhe.${ext}` : undefined,
    photo: Boolean(photos),
    inStock,
  };
}

function product(
  p: Omit<Product, "id" | "angles" | "variants" | "sizes" | "inStock" | "externalBuyUrl"> & {
    colors: (ColorId | VariantSpec)[];
    /** Pasta das fotos em `public/uniformes/` (padrão: o slug). */
    dir?: string;
    /** Cores esgotadas no momento (id da variante). */
    soldOut?: string[];
    sizes?: Size[];
    externalBuyUrl?: string;
  },
): Product {
  const { colors, dir = p.slug, soldOut = [], sizes = SIZES, externalBuyUrl = WHATSAPP_ORDER_URL, ...rest } = p;
  const variants = colors.map((c) => variant(dir, c, !soldOut.includes(typeof c === "string" ? c : c.id)));
  return {
    id: p.slug,
    ...rest,
    sizes,
    variants,
    externalBuyUrl,
    angles: variants[0].angles,
    inStock: variants.some((v) => v.inStock),
  };
}

export const products: Product[] = [
  product({
    slug: "pulseira",
    dir: "acessorios/pulseira",
    name: "Pulseira Oficial PCVP",
    category: "acessorio",
    gender: "unissex",
    description: "Lançamento: a pulseira do PCVP com o lema “De suor e areia, levantamos gigantes”. Em branco, laranja ou preto, tamanho único.",
    badge: "Lançamento",
    sizes: ["Único"],
    colors: ["laranja", "preto", "branco"],
  }),
  product({
    slug: "manga-media-oficial",
    name: "Camisa Manga Média Oficial",
    category: "manga-media",
    gender: "unissex",
    description: "O novo modelo da coleção em três cores: manga média que protege do sol sem travar o movimento.",
    badge: "Novo",
    colors: ["branco", "preto", "laranja"],
  }),
  product({
    slug: "manga-media-masculina",
    name: "Camisa Manga Média Masculina",
    category: "manga-media",
    gender: "masculino",
    description: "Manga até o meio do braço: protege do sol sem travar o movimento.",
    colors: ["laranja"],
  }),
  product({
    slug: "regata-masculina",
    name: "Camisa Regata Masculina",
    category: "regata",
    gender: "masculino",
    description: "Cava ampla para liberdade total no ataque e no bloqueio. Tecido leve com proteção UV, em três modelos.",
    colors: [
      "laranja",
      // segundo modelo laranja (estampa camuflada): bolinha com o detalhe em laranja escuro para diferenciar do oficial
      { id: "laranja-modelo2", color: "laranja", name: "Laranja camuflada (modelo 2)", swatch: "#ff6a13", swatchAccent: "#a8390a" },
      "preto",
    ],
  }),
  product({
    slug: "polos",
    name: "Camisa Polo Oficial",
    category: "polo",
    gender: "unissex",
    description: "Polo com estampa camuflada do PCVP, gola e punhos com friso: para torneios, viagens e o dia a dia do time.",
    badge: "Novo",
    colors: ["laranja", "preto"],
  }),
  product({
    slug: "moletons",
    name: "Moletom com Capuz",
    category: "moletom",
    gender: "unissex",
    description: "Moletom com capuz e estampa camuflada do PCVP, para o fim de tarde na areia e as viagens de torneio.",
    badge: "Novo",
    colors: ["laranja", "preto"],
  }),
  product({
    slug: "manga-longa",
    name: "Camisa Manga Longa",
    category: "manga-longa",
    gender: "unissex",
    description: "Recortes laterais em laranja e preto e manga até o punho: o braço todo coberto nos treinos de sol forte.",
    badge: "Novo",
    colors: ["laranja", "preto"],
  }),
  product({
    slug: "short-masculino",
    name: "Short Masculino",
    category: "short",
    gender: "masculino",
    description: "Cós com cordão, secagem rápida e faixas laterais na cor da marca.",
    colors: ["preto"],
  }),
  product({
    slug: "short-feminino",
    name: "Short Feminino",
    category: "short",
    gender: "feminino",
    description: "Comprimento curto, cós firme e tecido que não marca na areia.",
    badge: "Novo",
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

/** Contato geral com a loja (dúvidas, encomenda para times e turmas). */
export function contactUrl(text = "Olá! Vim pela loja do site do PCVP e quero encomendar uniformes para o meu time/turma.") {
  return WHATSAPP_ORDER_URL.replace("{mensagem}", encodeURIComponent(text));
}

/* -------------------------------------------------------------------------- */
/*                     vitrine: coleções e campanhas                          */
/* -------------------------------------------------------------------------- */

/** Filtros da grade. As coleções e campanhas só aplicam um filtro pronto. */
export type StoreFilter = {
  gender: "todos" | "masculino" | "feminino";
  category: "todas" | Category;
  color: "todas" | ColorId;
};
export const DEFAULT_FILTER: StoreFilter = { gender: "todos", category: "todas", color: "todas" };

/** Card de coleção/categoria: filtra a grade. A imagem é a frente da 1ª cor de `product` (ou a cor `color`). */
export type Collection = {
  id: string;
  title: string;
  description: string;
  filter: Partial<StoreFilter>;
  product: string;
  /** Id da variante cuja frente ilustra o card (padrão: a 1ª). */
  color?: string;
};

export const collections: Collection[] = [
  { id: "pulseira", title: "Pulseira", description: "Lançamento em 3 cores", filter: { category: "acessorio" }, product: "pulseira" },
  { id: "manga-media", title: "Manga Média", description: "Proteção do sol em 4 opções", filter: { category: "manga-media" }, product: "manga-media-oficial", color: "laranja" },
  { id: "regata", title: "Regatas", description: "Liberdade no ataque", filter: { category: "regata" }, product: "regata-masculina", color: "laranja-modelo2" },
  { id: "polo", title: "Polos", description: "Do torneio à viagem", filter: { category: "polo" }, product: "polos" },
  { id: "moletom", title: "Moletons", description: "Capuz para o fim de tarde", filter: { category: "moletom" }, product: "moletons" },
  { id: "manga-longa", title: "Manga Longa", description: "O braço todo protegido", filter: { category: "manga-longa" }, product: "manga-longa" },
  { id: "shorts", title: "Shorts", description: "Secagem rápida na areia", filter: { category: "short" }, product: "short-masculino" },
  { id: "feminino", title: "Feminino", description: "Modelagem feita para elas", filter: { gender: "feminino" }, product: "short-feminino" },
];

/**
 * Banner de campanha com foto de atleta usando o uniforme. A foto é
 * `public/uniformes/campanhas/<id>.{jpg,jpeg,png,webp}`; enquanto ela não
 * existe, o banner mostra as fotos das peças (`fallback`). O botão abre a
 * ficha de `product` (Visão 3D + compra).
 */
export type Campaign = {
  id: string;
  eyebrow: string;
  title: string;
  /** Trecho do título em itálico laranja. */
  accent: string;
  description: string;
  cta: string;
  product: string;
  /** Fotos de peças exibidas enquanto não há foto de atleta (resolvidas por `lib/store.ts`). */
  fallback: string[];
  imageAlt: string;
  /** Ponto focal da foto (CSS `object-position`), ex.: "50% 20%". */
  focus?: string;
  /** Resolvido por `lib/store.ts`: caminho da foto do atleta, ou `null`. */
  image: string | null;
  /**
   * Recortes de atletas com fundo transparente (PNGs em `public/uniformes/campanhas/`),
   * exibidos lado a lado em diagonal sobre o fundo da marca, no lugar das peças
   * flutuantes. Resolvido por `lib/store.ts`: só entram os arquivos que existem.
   */
  cutouts?: Cutout[];
};

/** Peça de um banner sem foto: produto, cor e ângulo (padrão: frente). */
export type PieceRef = [product: string, color: ColorId, angle?: AngleKey];
/**
 * Recorte de atleta no grupo do banner. As medidas são frações da ALTURA do
 * grupo (a do atleta mais alto): `height` é a altura do quadro do atleta e `x`
 * a posição da borda esquerda do quadro (pode ser negativa). O quadro tem proporção fixa 29:50 e a
 * foto entra com `object-cover object-top`. Ajuste `x` para aproximar/afastar
 * (a sobreposição fica igual em qualquer tela) e `z` para decidir quem fica
 * na frente.
 */
export type Cutout = {
  src: string;
  alt: string;
  /** Etiqueta abaixo do atleta. */
  label: string;
  /** Etiqueta curta para o celular (opcional). */
  shortLabel?: string;
  height: number;
  x: number;
  z?: number;
  /** Largura ÷ altura do PNG (lido no build por `lib/store.ts`), para pedir a resolução certa. */
  ratio?: number;
  /**
   * Quadro com a largura inteira do PNG (sem cortar as laterais com `object-cover`),
   * para poses com o braço aberto. Sem isso, o quadro é o padrão 29:50.
   */
  wide?: boolean;
};
export type CampaignConfig = Omit<Campaign, "image" | "fallback" | "cutouts"> & {
  fallback: PieceRef[];
  /** PNGs transparentes em `public/uniformes/campanhas/` (o primeiro fica à frente, à esquerda). */
  cutouts?: (Omit<Cutout, "src" | "ratio"> & { file: string })[];
};
const camisa = (slug: string, cor: ColorId, angulo?: AngleKey): PieceRef => [slug, cor, angulo];

export const campaigns: CampaignConfig[] = [
  {
    id: "colecao-oficial",
    eyebrow: "Coleção oficial",
    title: "Vista as cores da",
    accent: "areia",
    description: "Regata oficial, Manga Média e Short Feminino que o time usa nos torneios, com proteção UV e secagem rápida. Gire cada peça em 360° e peça pelo WhatsApp.",
    cta: "Ver a regata",
    product: "regata-masculina",
    fallback: [camisa("regata-masculina", "laranja"), camisa("short-masculino", "preto")],
    imageAlt: "Três atletas do PCVP com a regata oficial, a manga média e o short feminino",
    focus: "50% 25%",
    // trio: Laryssa à esquerda e Alana à direita, à frente do Felippe e sobrepondo de leve os braços dele
    cutouts: [
      {
        file: "laryssa-conjunto.png",
        alt: "Atleta do PCVP vestindo a camisa manga média branca e o short feminino laranja",
        label: "Manga Média branca + Short",
        shortLabel: "Conjunto",
        // quase do porte do Felippe; x negativo: o grupo cresce para a esquerda e o Felippe e a Alana não saem do lugar
        height: 0.94,
        x: -0.035,
        z: 2,
      },
      { file: "felippe-regata.png", alt: "Atleta do PCVP vestindo a regata oficial laranja e preta", label: "Regata oficial", shortLabel: "Regata", height: 1, x: 0.2675, wide: true, z: 1 },
      { file: "alana-media-preta.png", alt: "Atleta do PCVP vestindo a camisa manga média preta", label: "Manga Média preta", shortLabel: "Manga Média", height: 0.8, x: 0.765, z: 2 },
    ],
  },
  {
    id: "masculino",
    eyebrow: "Em quadra · Masculino",
    title: "Feita para o",
    accent: "ataque",
    description: "Regata de cava ampla e short com faixas laterais.",
    cta: "Comprar a regata",
    product: "regata-masculina",
    fallback: [camisa("regata-masculina", "laranja", "diagonal"), camisa("short-masculino", "preto", "diagonal")],
    imageAlt: "Atleta do PCVP com a regata laranja",
    focus: "50% 20%",
  },
  {
    id: "feminino",
    eyebrow: "Em quadra · Feminino",
    title: "Firme em cada",
    accent: "mergulho",
    description: "Short feminino de cós firme e viés laranja.",
    cta: "Comprar o short",
    product: "short-feminino",
    fallback: [camisa("short-feminino", "preto"), camisa("short-feminino", "laranja")],
    imageAlt: "Atleta do PCVP com o short feminino",
    focus: "50% 30%",
  },
  {
    id: "manga-media",
    eyebrow: "Lançamento",
    title: "Manga Média em",
    accent: "três cores",
    description: "Branca, preta e laranja: o novo modelo oficial para treinos de sol forte e dias de torneio.",
    cta: "Escolher a cor",
    product: "manga-media-oficial",
    fallback: [camisa("manga-media-oficial", "branco"), camisa("manga-media-oficial", "preto"), camisa("manga-media-oficial", "laranja")],
    imageAlt: "Atletas do PCVP com a nova camisa manga média nas três cores",
    focus: "50% 30%",
  },
];

/* -------------------------------------------------------------------------- */
/*                 vitrine interativa: troca de uniforme                      */
/* -------------------------------------------------------------------------- */

/**
 * Um "look" da vitrine de troca: o mesmo atleta, na mesma pose e no mesmo
 * enquadramento, vestindo uma peça. Os PNGs (sem fundo, todos com o mesmo
 * tamanho e alinhados pixel a pixel) ficam em `public/uniformes/troca-uniforme/`.
 * `product` + `color` ligam o look à peça do catálogo (WhatsApp e ficha 3D).
 */
export type SwapLook = {
  id: string;
  /** Arquivo em `public/uniformes/troca-uniforme/`. */
  file: string;
  product: string;
  color: ColorId;
  /** Linha da peça (etiqueta acima do título). */
  line: string;
  /** Título grande da vitrine. */
  title: string;
  /** Nome da cor como aparece na peça (ex.: "Laranja e Preta"). */
  colorName: string;
  /** Rótulo curto do seletor no celular. */
  short: string;
  /** Amostras de cor do indicador: só as cores reais da peça (a 1ª é a principal). */
  swatches: string[];
  description: string;
};

/** Look resolvido por `lib/store.ts`: caminho público e proporção (largura ÷ altura) do PNG. */
export type ResolvedSwapLook = Omit<SwapLook, "file"> & { src: string; ratio: number };

export const uniformSwap = {
  eyebrow: "Linha oficial",
  hint: "Troque o uniforme",
  perks: ["Proteção UV", "Secagem rápida", "Modelagem de quadra"],
  athleteAlt: "Felippe, atleta do PCVP,",
  looks: [
    {
      id: "regata",
      file: "felippe-regata.png",
      product: "regata-masculina",
      color: "laranja",
      line: "Regata",
      title: "Regata Oficial",
      colorName: "Laranja e Preta",
      short: "Regata",
      swatches: ["#ff4d1f", "#141414"],
      description: "Cava ampla para liberdade total no ataque e no bloqueio. Tecido leve com proteção UV e secagem rápida.",
    },
    {
      id: "media-laranja-preta",
      file: "media-laranja-preta.png",
      product: "manga-media-masculina",
      color: "laranja",
      line: "Manga Média",
      title: "Manga Média Oficial",
      colorName: "Laranja e Preta",
      short: "Oficial",
      swatches: ["#ff3b1f", "#141414"],
      description: "Raglan laranja e preta com manga até o meio do braço: protege do sol sem travar o movimento.",
    },
    {
      id: "media-laranja",
      file: "media-laranja.png",
      product: "manga-media-oficial",
      color: "laranja",
      line: "Manga Média",
      title: "Manga Média",
      colorName: "Laranja",
      short: "Laranja",
      swatches: ["#ff7a1a"],
      description: "O laranja do PCVP com o grafismo do coelho. Proteção UV e secagem rápida para treinos longos de sol.",
    },
    {
      id: "media-preta",
      file: "media-preta.png",
      product: "manga-media-oficial",
      color: "preto",
      line: "Manga Média",
      title: "Manga Média",
      colorName: "Preta",
      short: "Preta",
      swatches: ["#161616"],
      description: "Preta com detalhes laranja e o coelho em tom sobre tom. Modelagem de quadra que acompanha cada salto.",
    },
    {
      id: "media-branca",
      file: "media-branca.png",
      product: "manga-media-oficial",
      color: "branco",
      line: "Manga Média",
      title: "Manga Média",
      colorName: "Branca",
      short: "Branca",
      swatches: ["#f4f4f2"],
      description: "Branca com o traço laranja do coelho: a mais fresca sob o sol do meio-dia, com proteção UV.",
    },
  ] satisfies SwapLook[],
};

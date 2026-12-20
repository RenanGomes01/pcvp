"use client";

import { priceLabel, Segmented, useTilt } from "@/components/store/controls";
import {
  CATEGORY_LABEL,
  COLOR_LABEL,
  COLORS,
  DEFAULT_FILTER,
  GENDER_LABEL,
  type Category,
  type ColorId,
  type Product,
  type StoreFilter,
} from "@/config/store";
import { cn } from "@/lib/utils";
import { ArrowUpRight, MessageCircle, Rotate3d, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import type { ReactNode } from "react";

export const matches = (p: Product, f: StoreFilter) =>
  (f.gender === "todos" || p.gender === f.gender || p.gender === "unissex") &&
  (f.category === "todas" || p.category === f.category) &&
  (f.color === "todas" || p.variants.some((v) => v.color === f.color));

const isDefault = (f: StoreFilter) => f.gender === "todos" && f.category === "todas" && f.color === "todas";

/**
 * Vitrine: filtros (gênero, peça, cor) + grade de cards. Controlada pelo
 * `StoreFront` (as coleções e campanhas também mudam o filtro). Clicar num
 * card abre a ficha (Visão 3D + compra) já na cor filtrada.
 */
export default function Catalog({
  products,
  filter,
  onFilter,
  onOpen,
  promo,
}: {
  products: Product[];
  filter: StoreFilter;
  onFilter: (f: StoreFilter) => void;
  onOpen: (p: Product, color?: string) => void;
  /**
   * Card promocional no fim da grade. Ocupa exatamente as colunas que sobram na
   * última linha (2 no celular, 3 no desktop), então a grade nunca fica com buraco.
   */
  promo?: Promo;
}) {
  const reduced = useReducedMotion();
  const list = products.filter((p) => matches(p, filter));
  // linha escolhida (coleção ou qualquer filtro): cada cor vira um card, para todas as opções aparecerem de uma vez;
  // na vitrine padrão fica um card por peça
  const expanded = !isDefault(filter);
  const cards = list.flatMap((p): { product: Product; variant?: string; key: string }[] =>
    expanded
      ? p.variants.filter((v) => filter.color === "todas" || v.color === filter.color).map((v) => ({ product: p, variant: v.id, key: `${p.id}-${v.id}` }))
      : [{ product: p, variant: undefined, key: p.id }],
  );
  const set = <K extends keyof StoreFilter>(k: K) => (v: StoreFilter[K]) => onFilter({ ...filter, [k]: v });
  const colors = (Object.keys(COLORS) as ColorId[]).filter((c) => products.some((p) => p.variants.some((v) => v.color === c)));

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
        <Segmented
          id="loja-genero"
          label="Filtrar por gênero"
          onChange={set("gender")}
          options={[
            { value: "todos", label: "Todos" },
            { value: "masculino", label: "Masculino" },
            { value: "feminino", label: "Feminino" },
          ]}
          value={filter.gender}
        />
        <Segmented
          id="loja-peca"
          label="Filtrar por peça"
          onChange={set("category")}
          options={[{ value: "todas" as const, label: "Todas as peças" }, ...(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))]}
          size="sm"
          value={filter.category}
        />
        <ColorFilter colors={colors} onChange={set("color")} value={filter.color} />
      </div>
      <div className="mb-6 flex min-h-8 items-center justify-between gap-3 text-sm text-neutral-400">
        <p aria-live="polite">
          {expanded ? (
            <>
              <span className="font-semibold text-white tabular-nums">{cards.length}</span> {cards.length === 1 ? "opção" : "opções"}
              {list.length > 1 && ` em ${list.length} peças`}
            </>
          ) : (
            <>
              <span className="font-semibold text-white tabular-nums">{list.length}</span> {list.length === 1 ? "peça" : "peças"}
            </>
          )}
        </p>
        {!isDefault(filter) && (
          <button
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-neutral-300 transition-colors hover:text-brand focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
            onClick={() => onFilter(DEFAULT_FILTER)}
            type="button"
          >
            <X aria-hidden className="size-3.5" /> Limpar filtros
          </button>
        )}
      </div>

      <motion.ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3" layout={!reduced}>
        <AnimatePresence mode="popLayout">
          {cards.map((c, i) => (
            <GridItem i={i} key={c.key} reduced={reduced}>
              <ProductCard onOpen={onOpen} product={c.product} variantId={c.variant} />
            </GridItem>
          ))}
          {promo && cards.length > 0 && (
            <GridItem className={promoSpan(cards.length)} i={cards.length} key="promo" reduced={reduced}>
              <PromoCard {...promo} />
            </GridItem>
          )}
        </AnimatePresence>
      </motion.ul>
      {list.length === 0 && (
        <p className="py-12 text-center text-sm text-neutral-400">
          Nenhuma peça com esses filtros.{" "}
          <button className="font-medium text-brand underline-offset-4 hover:underline" onClick={() => onFilter(DEFAULT_FILTER)} type="button">
            Ver todas
          </button>
        </p>
      )}
    </>
  );
}

/** Colunas que o card promocional ocupa para completar a última linha (grade de 2 e de 3). */
function promoSpan(n: number) {
  const mobile = n % 2 === 0 ? "col-span-2" : "col-span-1";
  const desktop = ["lg:col-span-3", "lg:col-span-2", "lg:col-span-1"][n % 3];
  return `${mobile} ${desktop}`;
}

function GridItem({ children, i, reduced, className }: { children: ReactNode; i: number; reduced: boolean | null; className?: string }) {
  return (
    <motion.li
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className={cn("h-full", className)}
      exit={{ opacity: 0, scale: reduced ? 1 : 0.94 }}
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 16 }}
      layout={!reduced}
      transition={{ duration: reduced ? 0.15 : 0.4, delay: reduced ? 0 : Math.min(i, 7) * 0.03, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.li>
  );
}

/** Filtro de cor: bolinhas com nome (rola na horizontal se faltar espaço). */
function ColorFilter({ colors, value, onChange }: { colors: ColorId[]; value: StoreFilter["color"]; onChange: (c: StoreFilter["color"]) => void }) {
  return (
    <div
      aria-label="Filtrar por cor"
      className="inline-flex max-w-full gap-1 overflow-x-auto overscroll-x-contain rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/10 [scrollbar-width:none] lg:ml-auto [&::-webkit-scrollbar]:hidden"
      role="radiogroup"
    >
      {(["todas", ...colors] as const).map((c) => {
        const active = c === value;
        return (
          <button
            aria-checked={active}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium whitespace-nowrap ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
              active ? "bg-white/10 text-white ring-brand/70" : "text-neutral-300 ring-transparent hover:text-white",
            )}
            key={c}
            onClick={() => onChange(c)}
            role="radio"
            type="button"
          >
            {c === "todas" ? (
              <span aria-hidden className="size-3.5 rounded-full bg-[conic-gradient(#ff6600_0_33%,#161616_0_66%,#f4f4f2_0)] ring-1 ring-white/30" />
            ) : (
              <span aria-hidden className="size-3.5 rounded-full ring-1 ring-white/30" style={{ background: COLORS[c].swatch }} />
            )}
            {c === "todas" ? "Todas as cores" : COLOR_LABEL[c]}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Card com inclinação 3D, troca para as costas no hover e cobrinha laranja na
 * borda. `variantId`: card de uma cor específica (linha escolhida), com o nome
 * da cor abaixo do nome da peça; sem ele, o card mostra a 1ª cor.
 */
function ProductCard({ product, variantId, onOpen }: { product: Product; variantId?: string; onOpen: (p: Product, color?: string) => void }) {
  const tilt = useTilt(6);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const front = variant.angles.find((a) => a.key === "frente") ?? variant.angles[0];
  // hover: costas (roupas) ou vista de cima (acessórios)
  const back = variant.angles.find((a) => a.key === "costas") ?? variant.angles.find((a) => a.key === "cima");

  return (
    <motion.button
      aria-haspopup="dialog"
      aria-label={`${product.name}${product.variants.length > 1 ? `, ${variant.name}` : ""}: ver em 3D, cores e tamanhos`}
      className="group relative block h-full w-full rounded-[1.75rem] p-px text-left focus-visible:outline-none"
      onClick={() => onOpen(product, variant.id)}
      onPointerLeave={tilt.onPointerLeave}
      onPointerMove={tilt.onPointerMove}
      style={tilt.style}
      type="button"
    >
      <span aria-hidden className="absolute inset-0 rounded-[1.75rem] bg-white/10 transition-opacity duration-500 group-hover:opacity-0 group-focus-visible:opacity-0" />
      <span
        aria-hidden
        className="border-beam absolute inset-0 rounded-[1.75rem] opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
      <span className="relative flex h-full flex-col overflow-hidden rounded-[calc(1.75rem-1px)] bg-neutral-900">
        <span className="relative block aspect-[4/5] bg-gradient-to-b from-white/[0.05] to-transparent">
          <span aria-hidden className="absolute inset-x-[20%] top-[12%] h-1/2 rounded-full bg-brand/0 blur-3xl transition-colors duration-700 group-hover:bg-brand/20" />
          <Image
            alt={`${product.name}, ${variant.name}`}
            className={cn("object-contain p-[7%] transition-[opacity,scale] duration-500 group-hover:scale-[1.04]", back && "group-hover:opacity-0")}
            fill
            sizes="(min-width: 1024px) 30vw, 45vw"
            src={front.src}
          />
          {back && (
            <Image
              alt=""
              className="object-contain p-[7%] opacity-0 transition-[opacity,scale] duration-500 group-hover:scale-[1.04] group-hover:opacity-100"
              fill
              sizes="(min-width: 1024px) 30vw, 45vw"
              src={back.src}
            />
          )}
          {/* reserva o canto do selo 3D: no celular as etiquetas quebram de linha em vez de ficar por baixo dele */}
          <span className={cn("absolute top-3 left-3 flex flex-wrap gap-1.5", variant.angles.length > 1 ? "right-16" : "right-3")}>
            {product.badge && (
              <span className="theme-fixed rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold tracking-wide text-on-brand uppercase shadow-md shadow-brand/30">
                {product.badge}
              </span>
            )}
            <span className="rounded-full bg-neutral-950/70 px-2 py-0.5 text-[10px] font-semibold text-neutral-200 ring-1 ring-white/10 backdrop-blur">
              {GENDER_LABEL[product.gender]}
            </span>
          </span>
          {variant.angles.length > 1 && (
            <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-neutral-950/70 px-2 py-0.5 text-[10px] font-semibold text-neutral-200 ring-1 ring-white/10 backdrop-blur">
              <Rotate3d aria-hidden className="size-3" /> 3D
            </span>
          )}
          {!variant.photo && (
            <span className="absolute right-3 bottom-3 rounded-full bg-neutral-950/70 px-2 py-0.5 text-[10px] font-medium text-neutral-400 ring-1 ring-white/10 backdrop-blur">
              Prévia
            </span>
          )}
          {!product.inStock && (
            <span className="absolute bottom-3 left-3 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">Esgotado</span>
          )}
        </span>
        <span className="flex flex-1 flex-col gap-2 p-3.5 sm:p-5">
          <span className="text-[10px] font-semibold tracking-[0.2em] text-brand uppercase sm:text-[11px]">{CATEGORY_LABEL[product.category]}</span>
          <span className="text-sm leading-snug font-semibold text-white sm:text-base">
            {product.name}
            {variantId && product.variants.length > 1 && <span className="mt-0.5 block text-xs font-medium text-neutral-400 sm:text-sm">{variant.name}</span>}
          </span>
          <span className="mt-auto flex flex-col items-start gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
            {/* cores lado a lado, sem sobreposição; contorno em rgb fixo (o tema claro inverte black/white) */}
            <span className="flex shrink-0 items-center gap-1.5 py-0.5 pl-0.5">
              {product.variants.map((v) => (
                <span
                  aria-hidden
                  className={cn(
                    "size-3.5 shrink-0 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.25)] sm:size-4 dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.3)]",
                    v.id === variant.id && product.variants.length > 1 && "outline-2 outline-offset-2 outline-brand",
                  )}
                  key={v.id}
                  style={{ background: `linear-gradient(135deg, ${v.swatch} 0 62%, ${v.swatchAccent ?? v.swatch} 62% 100%)` }}
                  title={v.name}
                />
              ))}
            </span>
            <span className="flex items-center gap-1 text-xs font-medium text-neutral-400 transition-colors group-hover:text-brand">
              {priceLabel(product.price)} <ArrowUpRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </span>
        </span>
      </span>
    </motion.button>
  );
}

export type Promo = { title: string; description: string; cta: string; href: string; /** Fotos de peças que preenchem o card. */ images?: string[] };

/**
 * Card de propaganda dentro da grade (encomenda para times/turmas). Usa
 * container query: estreito (1 coluna) empilha texto, peças e botão; largo
 * (2 ou 3 colunas) põe o texto à esquerda e as peças à direita.
 */
function PromoCard({ title, description, cta, href, images = [] }: Promo) {
  return (
    <a
      className="group theme-fixed @container relative flex h-full min-h-64 overflow-hidden rounded-[1.75rem] bg-brand text-on-brand shadow-lg shadow-brand/20 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
      href={href}
      rel="noopener noreferrer"
      target="_blank"
    >
      <span className="relative flex w-full flex-col justify-between gap-4 p-4 sm:p-7 @xl:flex-row @xl:items-center @xl:gap-8">
        <span aria-hidden className="pointer-events-none absolute -right-10 -bottom-16 font-serif text-[11rem] leading-none text-on-brand/10 italic transition-transform duration-700 group-hover:-translate-y-2 motion-reduce:transition-none sm:text-[14rem]">
          PCVP
        </span>
        <span className="relative flex flex-col @xl:max-w-sm @xl:flex-1">
          <span className="text-[10px] font-bold tracking-[0.25em] uppercase sm:text-[11px]">Times e turmas</span>
          <span className="mt-3 block text-xl leading-tight font-semibold sm:text-3xl">{title}</span>
          <span className="mt-2 block text-xs text-on-brand/75 sm:text-sm">{description}</span>
          <span className="mt-5 hidden w-fit items-center gap-2 rounded-xl bg-neutral-950 px-3.5 py-2.5 text-sm font-semibold text-white transition-transform group-hover:-translate-y-0.5 @xl:inline-flex">
            <MessageCircle aria-hidden className="size-4" /> {cta}
          </span>
        </span>
        {images.length > 0 && (
          // as peças ocupam só o espaço que sobra (posição absoluta): não esticam a linha da grade
          <span aria-hidden className="relative -mx-2 block min-h-16 flex-1 @xl:-my-4 @xl:min-h-72 @xl:self-stretch">
            <span className="absolute inset-0 flex items-center justify-center">
              {images.slice(0, 3).map((src, i, all) => (
                <span
                  className={cn(
                    "relative -mx-[5%] aspect-[4/5] h-[92%] max-h-80 max-w-[40%] drop-shadow-[0_14px_18px_rgb(0_0_0/0.28)] transition-transform duration-500 group-hover:-translate-y-1 motion-reduce:transition-none",
                    all.length === 3 && i === 1 ? "z-10 -translate-y-[6%]" : "",
                    all.length === 3 && i !== 1 && (i === 0 ? "-rotate-6" : "rotate-6"),
                  )}
                  key={src}
                >
                  <Image alt="" className="object-contain" fill sizes="(min-width: 1024px) 14vw, 20vw" src={src} />
                </span>
              ))}
            </span>
          </span>
        )}
        <span className="relative inline-flex w-fit items-center gap-2 rounded-xl bg-neutral-950 px-3.5 py-2.5 text-xs font-semibold text-white transition-transform group-hover:-translate-y-0.5 sm:text-sm @xl:hidden">
          <MessageCircle aria-hidden className="size-4" /> {cta}
        </span>
      </span>
    </a>
  );
}

"use client";

import Catalog, { matches } from "@/components/store/catalog";
import ProductSheet from "@/components/store/product-sheet";
import UniformSwap from "@/components/store/uniform-swap";
import { collections, contactUrl, DEFAULT_FILTER, storeConfig, type Campaign, type Collection, type Cutout, type Product, type ResolvedSwapLook, type StoreFilter } from "@/config/store";
import { cn } from "@/lib/utils";
import { ArrowDownRight, ArrowUpRight, MessageCircle, Rotate3d, ShoppingBag, Sparkles } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;
const wrap = "mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-12 xl:px-16";

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: reduced ? 0 : 24 }}
      transition={{ duration: reduced ? 0.2 : 0.7, delay: reduced ? 0 : delay, ease }}
      viewport={{ once: true, margin: "-60px" }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      {children}
    </motion.div>
  );
}

function SectionTitle({ eyebrow, title, description, action }: { eyebrow: string; title: ReactNode; description?: string; action?: ReactNode }) {
  return (
    <Reveal className="mb-8 flex flex-col gap-4 sm:mb-10 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-2xl">
        <p className="mb-3 text-xs font-medium tracking-[0.3em] text-brand uppercase">{eyebrow}</p>
        <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">{title}</h2>
        {description && <p className="mt-4 text-neutral-400">{description}</p>}
      </div>
      {action}
    </Reveal>
  );
}

/**
 * Loja em formato de vitrine editorial: banner da coleção, faixa de
 * vantagens, coleções, grade com filtros, banners de campanha (fotos de
 * atletas) e chamada final. Tudo compartilha o mesmo filtro e a mesma ficha
 * de produto (Visão 3D + compra pelo link externo).
 */
export default function StoreFront({ products, campaigns, swap = [] }: { products: Product[]; campaigns: Campaign[]; swap?: ResolvedSwapLook[] }) {
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<StoreFilter>(DEFAULT_FILTER);
  const [open, setOpen] = useState<Product | null>(null);
  const [openColor, setOpenColor] = useState<string | undefined>();
  const bySlug = (slug: string) => products.find((p) => p.slug === slug) ?? null;
  const shop = (slug: string) => {
    setOpenColor(undefined);
    setOpen(bySlug(slug));
  };
  const browse = (f: Partial<StoreFilter>) => {
    setFilter({ ...DEFAULT_FILTER, ...f });
    document.getElementById("uniformes")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  };
  const [hero, ...rest] = campaigns;
  // as três cores da Manga Média Oficial preenchem o card de encomendas
  const promoImages = (bySlug("manga-media-oficial")?.variants ?? []).map((v) => (v.angles.find((a) => a.key === "frente") ?? v.angles[0])?.src).filter(Boolean) as string[];
  const halves = rest.filter((c) => c.id === "masculino" || c.id === "feminino");
  const launch = rest.find((c) => c.id === "manga-media");

  return (
    <>
      {hero && (
        <section className={`${wrap} pt-24 sm:pt-28`} id="inicio">
          <CampaignBanner campaign={hero} onShop={shop} size="hero" />
        </section>
      )}

      <Perks />

      <section aria-labelledby="colecoes-titulo" className={`${wrap} scroll-mt-24 py-12 sm:py-16`} id="colecoes">
        <SectionTitle
          eyebrow="Coleções"
          title={
            <span id="colecoes-titulo">
              Escolha a sua <span className="font-serif font-normal text-brand italic">linha</span>
            </span>
          }
        />
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {collections.map((c, i) => (
            <li key={c.id}>
              <Reveal delay={i * 0.06}>
                <CollectionCard collection={c} count={products.filter((p) => matches(p, { ...DEFAULT_FILTER, ...c.filter })).reduce((n, p) => n + p.variants.length, 0)} onBrowse={browse} product={bySlug(c.product)} />
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      {swap.length > 0 && (
        <section aria-labelledby="linha-oficial-titulo" className={`${wrap} scroll-mt-24 py-12 sm:py-16`} id="linha-oficial">
          <Reveal>
            <UniformSwap
              looks={swap}
              onDetails={(p, color) => {
                setOpenColor(color);
                setOpen(p);
              }}
              products={products}
            />
          </Reveal>
        </section>
      )}

      <section className={`${wrap} scroll-mt-24 py-12 sm:py-16`} id="uniformes">
        <SectionTitle
          description="Abra qualquer peça para vê-la em 360°, conferir os detalhes e escolher a cor e o tamanho."
          eyebrow="Uniformes oficiais"
          title={
            <>
              Feitos para a <span className="font-serif font-normal italic">areia</span>
            </>
          }
        />
        <Catalog
          filter={filter}
          onFilter={setFilter}
          onOpen={(p, color) => {
            setOpenColor(color);
            setOpen(p);
          }}
          products={products}
          promo={{
            title: "Uniforme para o seu time",
            description: "Encomendas em quantidade para times, turmas e eventos.",
            cta: "Falar com a loja",
            href: contactUrl(),
            images: promoImages,
          }}
        />
      </section>

      {halves.length > 0 && (
        <section aria-label="Campanhas" className={`${wrap} scroll-mt-24 py-12 sm:py-16`} id="campanhas">
          <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
            {halves.map((c, i) => (
              <Reveal className="h-full" delay={i * 0.08} key={c.id}>
                <CampaignBanner campaign={c} onShop={shop} size="half" tone={i % 2 ? "brand" : "dark"} />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {launch && (
        <section aria-label="Lançamento" className={`${wrap} py-12 sm:py-16`}>
          <Reveal>
            <CampaignBanner campaign={launch} onShop={shop} size="wide" />
          </Reveal>
        </section>
      )}

      <section className={`${wrap} pt-8 pb-20 sm:pb-28`}>
        <Reveal className="flex flex-col items-start gap-6 rounded-[2rem] bg-white/[0.03] p-7 ring-1 ring-white/10 sm:p-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <p className="mb-3 inline-flex items-center gap-2 text-xs font-medium tracking-[0.3em] text-brand uppercase">
              <Sparkles aria-hidden className="size-3.5" /> Como comprar
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-4xl">Escolha, gire, peça.</h2>
            <p className="mt-3 text-sm text-neutral-400 sm:text-base">{storeConfig.note}</p>
          </div>
          <a
            className="theme-fixed group inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-brand pr-4 pl-5 text-sm font-semibold text-on-brand shadow-lg shadow-brand/25 transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
            href={contactUrl("Olá! Vim pela loja do site do PCVP e tenho uma dúvida sobre os uniformes.")}
            rel="noopener noreferrer"
            target="_blank"
          >
            <MessageCircle aria-hidden className="size-4" /> Tirar dúvidas no WhatsApp
            <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </a>
        </Reveal>
      </section>

      <ProductSheet color={openColor} onClose={() => setOpen(null)} product={open} />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  banners                                   */
/* -------------------------------------------------------------------------- */

type Tone = "texture" | "dark" | "brand";

/**
 * Banner de campanha. Com foto de atleta (`campaign.image`): a foto cobre o
 * banner e o texto fica sobre um degradê escuro. Sem foto: fundo da marca com o
 * recorte dos atletas (`campaign.cutouts`) ou as fotos das peças flutuando
 * (`campaign.fallback`). O texto fica sempre em coluna própria, fora da imagem.
 */
function CampaignBanner({ campaign: c, size, tone = "texture", onShop }: { campaign: Campaign; size: "hero" | "half" | "wide"; tone?: Tone; onShop: (slug: string) => void }) {
  const photo = c.image !== null;
  const brand = !photo && tone === "brand";
  const Heading = size === "hero" ? "h1" : "h2";
  const reduced = useReducedMotion();

  const text = (
    <div className={cn("relative z-10 flex flex-col", size === "half" ? "mt-auto p-6 sm:p-9" : "justify-center p-7 sm:p-12 lg:p-16", c.cutouts?.length && "max-lg:pt-2")}>
      <p className={cn("mb-4 inline-flex items-center gap-2 text-xs font-semibold tracking-[0.3em] uppercase", brand ? "text-on-brand" : "text-brand")}>
        {size === "hero" && <ShoppingBag aria-hidden className="size-3.5" />}
        {c.eyebrow}
      </p>
      <Heading
        className={cn(
          "font-semibold tracking-tight",
          size === "hero" ? "text-5xl sm:text-7xl xl:text-8xl" : "text-3xl sm:text-5xl",
          brand ? "text-on-brand" : "text-white",
        )}
      >
        {c.title} <span className={cn("font-serif font-normal italic", brand ? "text-white" : "text-brand")}>{c.accent}</span>
      </Heading>
      <p className={cn("mt-4 max-w-md text-sm sm:text-lg", brand ? "text-on-brand/80" : photo ? "text-neutral-200" : "text-neutral-400")}>{c.description}</p>
      <div className="mt-7 flex flex-wrap gap-3">
        <button
          className={cn(
            "group inline-flex h-12 items-center gap-2 rounded-xl pr-3 pl-5 text-sm font-semibold transition-[filter,transform] hover:brightness-110 focus-visible:ring-2 focus-visible:outline-none",
            brand ? "bg-neutral-950 text-white focus-visible:ring-white" : "theme-fixed bg-brand text-on-brand shadow-lg shadow-brand/25 focus-visible:ring-white",
          )}
          onClick={() => onShop(c.product)}
          type="button"
        >
          <Rotate3d aria-hidden className="size-4" /> {c.cta}
          <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </button>
        {size === "hero" && (
          <a
            className="group inline-flex h-12 items-center gap-2 rounded-xl bg-white/[0.06] pr-3 pl-5 text-sm font-semibold text-white ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
            href="#uniformes"
          >
            Ver todos os uniformes
            <ArrowDownRight aria-hidden className="size-4 transition-transform duration-300 group-hover:-rotate-45" />
          </a>
        )}
      </div>
    </div>
  );

  const shell = cn(
    "relative isolate overflow-hidden rounded-[2rem] ring-1",
    size === "hero" && "flex min-h-[36rem] flex-col lg:grid lg:min-h-[40rem] lg:grid-cols-[1.05fr_1fr]",
    size === "half" && "flex h-full min-h-[34rem] flex-col sm:min-h-[38rem]",
    size === "wide" && "lg:grid lg:min-h-[32rem] lg:grid-cols-[1fr_1.15fr]",
    photo
      ? "theme-fixed bg-neutral-950 ring-white/10"
      : tone === "brand"
        ? "theme-fixed bg-brand ring-brand"
        : tone === "dark"
          ? "bg-neutral-900 ring-white/10"
          : "ring-white/10",
  );

  if (photo) {
    return (
      <article className={shell}>
        <motion.div
          className="absolute inset-0 -z-10"
          initial={{ scale: reduced ? 1 : 1.06 }}
          transition={{ duration: 1.4, ease }}
          viewport={{ once: true }}
          whileInView={{ scale: 1 }}
        >
          <Image
            alt={c.imageAlt}
            className="object-cover"
            fill
            priority={size === "hero"}
            sizes={size === "half" ? "(min-width: 1024px) 50vw, 100vw" : "100vw"}
            src={c.image!}
            style={{ objectPosition: c.focus }}
          />
        </motion.div>
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 -z-10",
            size === "half" ? "bg-gradient-to-t from-black/85 via-black/35 to-transparent" : "bg-gradient-to-t from-black/85 via-black/40 to-black/10 lg:bg-gradient-to-r lg:from-black/85 lg:via-black/45 lg:to-transparent",
          )}
        />
        {text}
        {size !== "half" && <div aria-hidden className="hidden lg:block" />}
      </article>
    );
  }

  return (
    <article className={shell}>
      {tone === "texture" && (
        <>
          <span aria-hidden className="hero-texture absolute inset-0 -z-10" />
          <span aria-hidden className="hero-dither absolute inset-0 -z-10" />
        </>
      )}
      {tone === "dark" && <span aria-hidden className="absolute -top-24 -right-24 -z-10 size-96 rounded-full bg-brand/20 blur-3xl" />}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -z-10 font-serif leading-none italic select-none",
          size === "half" ? "top-4 -right-6 text-[9rem] sm:text-[12rem]" : "right-[-2%] bottom-[-6%] text-[11rem] sm:text-[18rem] lg:text-[22rem]",
          brand ? "text-on-brand/10" : "text-white/[0.06]",
        )}
      >
        PCVP
      </span>
      {size === "half" ? (
        <>
          <PieceStage className="h-72 sm:h-80" images={c.fallback} name={c.imageAlt} />
          {text}
        </>
      ) : (
        <>
          {text}
          {c.cutouts?.length ? (
            // no celular os atletas vêm antes do texto (aparecem já na primeira tela)
            <AthleteStage
              className={size === "hero" ? "order-first h-[21.5rem] sm:h-[32rem] lg:order-none lg:h-auto" : "h-96 sm:h-[30rem] lg:h-auto"}
              cutouts={c.cutouts}
              priority={size === "hero"}
            />
          ) : (
            <PieceStage className={size === "hero" ? "h-[22rem] sm:h-[28rem] lg:h-auto" : "h-80 sm:h-96 lg:h-auto"} images={c.fallback} name={c.imageAlt} />
          )}
        </>
      )}
    </article>
  );
}

/** Proporção padrão do quadro de cada atleta (largura ÷ altura). */
const FRAME = 29 / 50;

/** Proporção do quadro de um atleta: a do PNG inteiro com `wide` (pose de braço aberto), senão a padrão. */
const frameOf = (c: Cutout) => (c.wide && c.ratio ? c.ratio : FRAME);

/** Limites do grupo em unidades da altura do grupo: borda esquerda do quadro mais à esquerda e largura total. */
function groupBounds(cutouts: Cutout[]) {
  const left = Math.min(...cutouts.map((c) => c.x));
  const right = Math.max(...cutouts.map((c) => c.x + c.height * frameOf(c)));
  return { left, width: right - left };
}

/**
 * `sizes` do recorte. O grupo ocupa ≈ 48vw no desktop e ≈ 96vw no celular
 * (pedimos um pouco mais, com folga); o quadro do atleta é uma fração disso.
 * Com `object-cover`, uma foto mais larga que o quadro é ampliada até cobrir a
 * altura: a foto renderizada fica `ratio / FRAME` vezes mais larga que o
 * quadro. Sem essa conta o navegador baixaria uma versão do tamanho do quadro
 * e a ampliaria (ex.: Felippe, 2400×1792 com o atleta no meio).
 */
function cutoutSizes(c: Cutout, width: number) {
  const frame = frameOf(c);
  const cover = Math.max(1, (c.ratio ?? frame) / frame);
  const share = (c.height * frame) / width;
  const vw = (group: number) => `${Math.ceil(group * share * cover)}vw`;
  return `(min-width: 1024px) ${vw(52)}, ${vw(100)}`;
}

/**
 * Grupo de atletas (recortes transparentes) sobre o fundo da marca. O grupo
 * tem proporção fixa e cada atleta é posicionado em % dele (`Cutout.x`,
 * `height`, `z`), então a sobreposição leve entre eles é a mesma em qualquer
 * tela; a altura do grupo é limitada pela largura do palco (`cqw`), sem rolagem
 * lateral. Halo laranja e anéis atrás, sombra desfocada separada atrás de cada
 * corpo (nada de drop-shadow no `<img>`, que deixava a caixa da foto visível no
 * tema claro), base esmaecida e etiquetas abaixo de cada um, sem nada sobre
 * rostos. `object-cover object-top`: o corte é sempre embaixo, nunca na cabeça.
 * Entrada escalonada (o do meio primeiro), parallax em duas profundidades e
 * zoom leve no hover, tudo desligado com movimento reduzido.
 */
function AthleteStage({ cutouts, className, priority }: { cutouts: Cutout[]; className?: string; priority?: boolean }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const yFront = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [18, -18]);
  const yBack = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [8, -8]);
  const { left: x0, width } = groupBounds(cutouts);
  const maxZ = Math.max(...cutouts.map((c) => c.z ?? 1));
  // quem está mais atrás entra primeiro
  const order = [...cutouts].sort((a, b) => (a.z ?? 1) - (b.z ?? 1)).map((c) => c.src);
  return (
    <div className={cn("group/athlete relative isolate", className)} ref={ref}>
      {/* halo: laranja da marca, mais quente no tema claro e mais aceso no escuro */}
      <span
        aria-hidden
        className="absolute top-[4%] left-1/2 -z-10 aspect-square w-[min(120%,46rem)] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-brand)_42%,transparent),color-mix(in_oklab,var(--color-brand-soft)_16%,transparent)_55%,transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-brand)_55%,transparent),color-mix(in_oklab,var(--color-brand)_14%,transparent)_60%,transparent)]"
      />
      {/* anéis editoriais atrás dos atletas */}
      <span aria-hidden className="absolute top-[6%] left-1/2 -z-10 aspect-square w-[min(86%,33rem)] -translate-x-1/2 rounded-full border border-brand/35 dark:border-brand/25" />
      <span aria-hidden className="absolute top-[13%] left-1/2 -z-10 aspect-square w-[min(68%,26rem)] -translate-x-1/2 rounded-full border border-dashed border-white/15" />
      {/* área do grupo um pouco mais larga que o palco: no celular avança só sobre as margens transparentes das fotos;
          no desktop entra no recuo interno do bloco de texto (sem alcançar o texto) */}
      <div className="absolute -inset-x-3 top-[3%] bottom-12 [container-type:size] sm:bottom-14 lg:right-0 lg:-left-5">
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2" style={{ height: `min(100cqh, ${(100 / width).toFixed(2)}cqw)`, aspectRatio: width }}>
          {cutouts.map((c) => {
            const front = (c.z ?? 1) === maxZ && cutouts.length > 1;
            // o da ponta direita encosta na borda do cartão no celular: a etiqueta dele alinha pelo lado de dentro
            const rightmost = cutouts.length > 1 && c.x + c.height * frameOf(c) === x0 + width;
            return (
              <motion.div
                className="absolute bottom-0"
                key={c.src}
                style={{
                  left: `${(((c.x - x0) / width) * 100).toFixed(2)}%`,
                  width: `${((c.height * frameOf(c) * 100) / width).toFixed(2)}%`,
                  height: `${c.height * 100}%`,
                  zIndex: c.z ?? 1,
                  y: front ? yFront : yBack,
                }}
              >
                <motion.div
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  className="absolute inset-0"
                  initial={reduced ? false : { opacity: 0, scale: 0.96, y: 28 }}
                  transition={{ duration: 1.1, delay: 0.15 + order.indexOf(c.src) * 0.16, ease }}
                >
                  {/* profundidade: sombra desfocada atrás do corpo */}
                  <span aria-hidden className="absolute inset-x-[22%] top-[16%] bottom-[14%] rounded-[45%] bg-[rgb(90_40_0/0.16)] blur-2xl dark:bg-black/55" />
                  <span aria-hidden className="absolute inset-x-[28%] top-[6%] h-[30%] rounded-full bg-brand/0 blur-2xl dark:bg-brand/20" />
                  <div className="absolute inset-0 origin-bottom transition-transform duration-700 ease-out group-hover/athlete:scale-[1.02] motion-reduce:transition-none motion-reduce:group-hover/athlete:scale-100">
                    <Image
                      alt={c.alt}
                      className="[mask-image:linear-gradient(to_bottom,#000_74%,transparent_99%)] object-cover object-top"
                      fill
                      priority={priority}
                      quality={90}
                      sizes={cutoutSizes(c, width)}
                      src={c.src}
                    />
                  </div>
                  {/* etiqueta abaixo da foto, fora do corpo do atleta (curta no celular) */}
                  <p
                    className={cn(
                      "absolute top-full left-1/2 mt-2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-neutral-950/75 px-2.5 py-1.5 text-[11px] font-semibold tracking-wide whitespace-nowrap text-white ring-1 ring-white/10 backdrop-blur sm:mt-3 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs",
                      rightmost && "max-sm:right-[14%] max-sm:left-auto max-sm:translate-x-0",
                    )}
                  >
                    <span aria-hidden className="size-1.5 rounded-full bg-brand sm:size-2" />
                    {c.shortLabel ? (
                      <>
                        <span className="sm:hidden">{c.shortLabel}</span>
                        <span className="max-sm:hidden">{c.label}</span>
                      </>
                    ) : (
                      c.label
                    )}
                  </p>
                </motion.div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** Fotos das peças "flutuando" (substituem a foto do atleta até ela chegar). */
function PieceStage({ images, className, name }: { images: string[]; className?: string; name: string }) {
  const reduced = useReducedMotion();
  const n = images.length;
  // posições em % do palco: [left, top, largura, rotação, z]
  const layout: [number, number, number, number, number][] =
    n >= 3
      ? [
          [2, 14, 44, -8, 1],
          [28, 4, 48, 0, 3],
          [54, 14, 44, 8, 2],
        ]
      : n === 2
        ? [
            [6, 4, 58, -4, 2],
            [44, 22, 52, 5, 1],
          ]
        : [[18, 4, 64, 0, 1]];
  return (
    <div aria-label={`Prévia: ${name}`} className={cn("relative", className)} role="img">
      {images.slice(0, 3).map((src, i) => {
        const [left, top, w, rot, z] = layout[i];
        return (
          <motion.div
            animate={reduced ? undefined : { y: [0, -12, 0] }}
            className="absolute aspect-[4/5]"
            key={src}
            style={{ left: `${left}%`, top: `${top}%`, width: `${w}%`, zIndex: z, maxHeight: "92%", rotate: rot }}
            transition={{ duration: 6 + i, repeat: Infinity, ease: "easeInOut", delay: i * 0.6 }}
          >
            <Image alt="" className="object-contain drop-shadow-[0_24px_30px_rgb(0_0_0/0.35)]" fill sizes="(min-width: 1024px) 26vw, 50vw" src={src} />
          </motion.div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                         faixa de vantagens / coleções                      */
/* -------------------------------------------------------------------------- */

/** Faixa laranja com as vantagens, em loop (parada com movimento reduzido). */
function Perks() {
  const items = storeConfig.perks;
  const half = [...items, ...items];
  return (
    <div aria-label="Vantagens da loja" className="theme-fixed relative mt-8 overflow-hidden bg-brand py-3.5 text-on-brand sm:mt-10" role="region">
      <ul className="flex w-max animate-marquee items-center motion-reduce:animate-none">
        {[...half, ...half].map((p, i) => (
          <li aria-hidden={i >= items.length} className="flex shrink-0 items-center gap-6 pr-6 text-sm font-semibold tracking-wide uppercase sm:text-base" key={i}>
            {p}
            <span aria-hidden className="size-1.5 rounded-full bg-on-brand/50" />
          </li>
        ))}
      </ul>
    </div>
  );
}

function CollectionCard({ collection: c, product, count, onBrowse }: { collection: Collection; product: Product | null; count: number; onBrowse: (f: Partial<StoreFilter>) => void }) {
  const v = product?.variants.find((x) => x.id === c.color) ?? product?.variants[0];
  const src = (v?.angles.find((a) => a.key === "frente") ?? v?.angles[0])?.src;
  return (
    <button
      className="group relative block w-full overflow-hidden rounded-[1.75rem] bg-neutral-900 text-left ring-1 ring-white/10 transition-shadow hover:ring-brand/50 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
      onClick={() => onBrowse(c.filter)}
      type="button"
    >
      <span className="relative block aspect-square">
        <span aria-hidden className="absolute inset-0 bg-gradient-to-br from-brand/0 via-transparent to-brand/0 transition-colors duration-700 group-hover:from-brand/15 group-hover:to-brand/25" />
        {src && (
          <Image
            alt=""
            className="object-contain p-[10%] transition-transform duration-700 group-hover:-translate-y-1 group-hover:scale-105 motion-reduce:transition-none"
            fill
            sizes="(min-width: 1024px) 22vw, 45vw"
            src={src}
          />
        )}
      </span>
      <span className="flex items-end justify-between gap-2 border-t border-white/5 p-4 sm:p-5">
        <span className="min-w-0">
          <span className="block text-base leading-tight font-semibold text-white sm:text-2xl">{c.title}</span>
          <span className="mt-1 block text-[11px] text-neutral-400 sm:text-xs">
            <span className="max-sm:hidden">{c.description} · </span>
            {count} {count === 1 ? "opção" : "opções"}
          </span>
        </span>
        <span className="theme-fixed grid size-8 shrink-0 place-items-center rounded-full bg-brand text-on-brand transition-transform duration-300 group-hover:-rotate-45 sm:size-10">
          <ArrowDownRight aria-hidden className="size-4" />
        </span>
      </span>
    </button>
  );
}

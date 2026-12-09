"use client";

import { priceLabel, Segmented, SizePicker, Swatches } from "@/components/store/controls";
import { CATEGORY_LABEL, checkoutUrl, SIZES, type Category, type FrameRegion, type Gender, type Look, type OrderLine, type Product, type Size } from "@/config/store";
import { cn } from "@/lib/utils";
import PcvpRabbit from "@/components/site/pcvp-rabbit";
import { ArrowUpRight, RotateCcw, Shirt } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useState, type ReactNode } from "react";

type TopCategory = Exclude<Category, "short">;
const TOPS: TopCategory[] = ["regata", "manga-media", "manga-longa"];

type ViewMode = "conjunto" | "camisa" | "short";

const CAPTION: Record<ViewMode, string> = {
  conjunto: "Corpo inteiro",
  camisa: "Da cintura para cima",
  short: "Da cintura para baixo",
};

/** Trechos do modelo ilustrado (canvas 600×900): cabeça→barra e cintura→pés. */
const ILLUSTRATION_FRAMING: Look["framing"] = { camisa: [0.011, 0.639], short: [0.494, 1.017] };

/**
 * "Câmera" de cada modo: amplia o trecho [topo, base] (frações da altura) até
 * ocupar o palco e o centraliza. Origem no centro, então
 * y% = (0,5 − centro) × escala × 100.
 */
function camera(mode: ViewMode, framing: Look["framing"]) {
  if (mode === "conjunto") return { scale: 1, y: "0%" };
  const [a, b]: FrameRegion = framing[mode];
  const scale = Math.min(2.2, 1 / (b - a));
  return { scale, y: `${((0.5 - (a + b) / 2) * scale * 100).toFixed(2)}%` };
}

const BUY_LABEL: Record<ViewMode, string> = {
  conjunto: "Garantir este conjunto",
  camisa: "Garantir esta camisa",
  short: "Garantir este short",
};

/**
 * Provador "Monte seu Look": modelo ilustrado (masculino/feminino, em
 * `public/uniformes/modelo/`) e, por cima, os recortes PNG das peças
 * (`cutoutImage`, mesmo enquadre 600×900 do modelo). Trocar uma peça faz a
 * nova "vestir" de cima para baixo.
 *
 * Modos "Conjunto" / "Só Camisa" / "Só Short": a "câmera" (escala +
 * deslocamento) anima entre o corpo inteiro e o recorte da cintura para cima
 * ou para baixo, nos dois sentidos e interrompível no meio. O pedido segue o
 * modo: conjunto (2 peças) ou só a peça em foco — sempre como `OrderLine[]`,
 * pronto para um checkout nativo no futuro.
 */
export default function LookBuilder({ products, looks = [] }: { products: Product[]; looks?: Look[] }) {
  const reduced = useReducedMotion();
  const [side, setSide] = useState<"frente" | "costas">("frente");
  const [gender, setGender] = useState<Exclude<Gender, "unissex">>("masculino");
  const [mode, setMode] = useState<ViewMode>("conjunto");
  const [topCat, setTopCat] = useState<TopCategory>("regata");
  const [topColor, setTopColor] = useState<string>("laranja");
  const [shortColor, setShortColor] = useState<string>("preto");
  const [topSize, setTopSize] = useState<Size | null>(null);
  const [shortSize, setShortSize] = useState<Size | null>(null);
  const [nudge, setNudge] = useState(0);

  const find = (cat: Category) =>
    products.find((p) => p.category === cat && p.gender === gender) ?? products.find((p) => p.category === cat && p.gender === "unissex");
  const top = find(topCat);
  const short = find("short");
  // a cor escolhida pode não existir na peça nova: cai na primeira
  const topVariant = top?.variants.find((v) => v.id === topColor) ?? top?.variants[0];
  const shortVariant = short?.variants.find((v) => v.id === shortColor) ?? short?.variants[0];

  // combinação com foto real de corpo inteiro? (senão, modelo ilustrado + recortes)
  const look = looks.find(
    (l) =>
      l.gender === gender &&
      l.top.slug === top?.slug &&
      l.top.color === topVariant?.id &&
      l.short.slug === short?.slug &&
      l.short.color === shortVariant?.id,
  );

  const wantsTop = mode !== "short";
  const wantsShort = mode !== "camisa";
  const lines: OrderLine[] = [];
  if (wantsTop && top && topVariant && topSize) lines.push({ product: top, variant: topVariant, size: topSize, quantity: 1 });
  if (wantsShort && short && shortVariant && shortSize) lines.push({ product: short, variant: shortVariant, size: shortSize, quantity: 1 });
  const ready = lines.length === (wantsTop ? 1 : 0) + (wantsShort ? 1 : 0);
  const href = ready ? checkoutUrl(lines) : null;

  // mexer numa peça que está fora do enquadramento volta para o corpo inteiro (para ver a troca)
  const touchTop = () => mode === "short" && setMode("conjunto");
  const touchShort = () => mode === "camisa" && setMode("conjunto");

  const dress = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: -28, scale: 0.97, filter: "blur(6px)" },
        animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
        exit: { opacity: 0, y: 14, scale: 1.02, filter: "blur(4px)" },
      };
  const cam = camera(mode, look?.framing ?? ILLUSTRATION_FRAMING);
  const caption = CAPTION[mode];

  const reset = () => {
    setMode("conjunto");
    setSide("frente");
    setTopCat("regata");
    setTopColor("laranja");
    setShortColor("preto");
    setTopSize(null);
    setShortSize(null);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
      {/* palco (fica parado no desktop enquanto os controles rolam) */}
      <div className="flex flex-col gap-3 lg:sticky lg:top-24 lg:self-start">
        <Segmented
          id="look-modo"
          label="Visualização"
          onChange={setMode}
          options={[
            { value: "conjunto", label: "Conjunto" },
            { value: "camisa", label: "Só Camisa" },
            { value: "short", label: "Só Short" },
          ]}
          value={mode}
        />
        {/*
          O próprio card carrega a cobrinha: `.border-beam-ring` herda o
          border-radius do card e fica exatamente sobre a borda dele, sem
          wrapper que estica com a linha do grid (era o que sobrava na base).
        */}
        <div className="relative overflow-hidden rounded-[2rem] bg-neutral-900 ring-1 ring-white/10">
          <span aria-hidden className="pointer-events-none absolute inset-x-[10%] top-[6%] h-2/3 rounded-full bg-brand/15 blur-3xl" />
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white/[0.05] to-transparent" />
          <PcvpRabbit className="pointer-events-none absolute top-5 right-5 z-[1] w-10 text-white/10" />
          <div className="absolute top-3 left-3 z-[2]">
            <AnimatePresence initial={false} mode="wait">
              {look ? (
                <motion.div animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} initial={{ opacity: 0, y: -6 }} key="lados" transition={{ duration: 0.2 }}>
                  <Segmented
                    id="look-lado"
                    label="Lado da foto"
                    onChange={setSide}
                    options={[
                      { value: "frente", label: "Frente" },
                      { value: "costas", label: "Costas" },
                    ]}
                    size="sm"
                    value={side}
                  />
                </motion.div>
              ) : (
                <motion.span
                  animate={{ opacity: 1, y: 0 }}
                  className="block rounded-full bg-neutral-950/70 px-2.5 py-1 text-[10px] font-medium text-neutral-400 ring-1 ring-white/10 backdrop-blur"
                  exit={{ opacity: 0, y: -6 }}
                  initial={{ opacity: 0, y: -6 }}
                  key="previa"
                  transition={{ duration: 0.2 }}
                >
                  Prévia ilustrativa · foto real em breve
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <div
            aria-label={`${look ? `Foto real (${side})` : "Prévia ilustrativa"}: atleta vestindo ${top?.name ?? ""} ${topVariant?.name ?? ""} e ${short?.name ?? ""} ${shortVariant?.name ?? ""}. Visualização: ${caption}.`}
            className="relative mx-auto aspect-[2/3] max-h-[min(58dvh,640px)] w-full max-w-[420px] lg:max-h-[min(72dvh,640px)]"
            role="img"
          >
            {/* câmera: escala + deslocamento por modo */}
            <motion.div
              animate={{ scale: cam.scale, y: cam.y }}
              className="absolute inset-0 origin-center will-change-transform"
              initial={false}
              transition={reduced ? { duration: 0 } : { duration: 0.85, ease: [0.65, 0, 0.35, 1] }}
            >
              <AnimatePresence initial={false}>
                {look ? (
                  // foto real: caimento de verdade, frente ou costas (next/image entrega WebP no tamanho da tela)
                  <motion.div
                    animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                    className="absolute inset-0"
                    exit={{ opacity: 0, filter: "blur(4px)" }}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 1.015, filter: "blur(6px)" }}
                    key={`${look.id}-${side}`}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <Image
                      alt=""
                      className="pointer-events-none object-contain select-none"
                      draggable={false}
                      fill
                      priority
                      sizes="(min-width: 1024px) 840px, 100vw"
                      src={look[side]}
                    />
                  </motion.div>
                ) : (
                  // prévia ilustrativa: modelo desenhado + recortes das peças
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="absolute inset-0"
                    exit={{ opacity: 0 }}
                    initial={{ opacity: 0 }}
                    key={`ilustracao-${gender}`}
                    transition={{ duration: 0.4 }}
                  >
                    <motion.img alt="" className="pointer-events-none absolute inset-0 size-full object-contain select-none" draggable={false} src={`/uniformes/modelo/${gender}.svg`} />
                    <AnimatePresence initial={false}>
                      {shortVariant && (
                        <motion.img
                          {...dress}
                          alt=""
                          className="pointer-events-none absolute inset-0 size-full object-contain select-none"
                          draggable={false}
                          key={shortVariant.cutoutImage}
                          src={shortVariant.cutoutImage}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        />
                      )}
                    </AnimatePresence>
                    <AnimatePresence initial={false}>
                      {topVariant && (
                        <motion.img
                          {...dress}
                          alt=""
                          className="pointer-events-none absolute inset-0 size-full object-contain drop-shadow-[0_6px_10px_rgba(0,0,0,0.25)] select-none"
                          draggable={false}
                          key={topVariant.cutoutImage}
                          src={topVariant.cutoutImage}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        />
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </div>

          {/* legenda do enquadramento */}
          <span className="pointer-events-none absolute bottom-4 left-4 z-[1] overflow-hidden rounded-full bg-neutral-950/70 px-3 py-1 text-[11px] font-medium text-neutral-200 ring-1 ring-white/10 backdrop-blur">
            <AnimatePresence initial={false} mode="wait">
              <motion.span
                animate={{ opacity: 1, y: 0 }}
                className="block"
                exit={{ opacity: 0, y: -8 }}
                initial={{ opacity: 0, y: 8 }}
                key={mode}
                transition={{ duration: 0.2 }}
              >
                {caption}
              </motion.span>
            </AnimatePresence>
          </span>

          <span aria-hidden className="border-beam-ring absolute inset-0 z-10 [--beam-duration:6s]" />
        </div>
      </div>

      {/* controles */}
      <div className="flex flex-col gap-6">
        <Group label="Modelo">
          <Segmented
            id="look-modelo"
            label="Modelo"
            onChange={(g) => setGender(g)}
            options={[
              { value: "masculino", label: "Masculino" },
              { value: "feminino", label: "Feminino" },
            ]}
            value={gender}
          />
        </Group>

        <Group dim={!wantsTop} label="Parte de cima" right={top && priceLabel(top.price)}>
          <Segmented
            id="look-cima"
            label="Parte de cima"
            onChange={(c) => {
              touchTop();
              setTopCat(c);
            }}
            options={TOPS.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))}
            size="sm"
            value={topCat}
          />
          {top && topVariant && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Swatches
                label="Cor da camisa"
                onChange={(c) => {
                  touchTop();
                  setTopColor(c);
                }}
                value={topVariant.id}
                variants={top.variants}
              />
              <span className="text-xs text-neutral-400">{topVariant.name}</span>
            </div>
          )}
          <SubLabel>Tamanho da camisa</SubLabel>
          <SizePicker
            invalid={nudge > 0 && wantsTop && !topSize}
            key={`t${nudge}`}
            label="Tamanho da camisa"
            onChange={(s) => {
              touchTop();
              setTopSize(s);
            }}
            sizes={top?.sizes ?? SIZES}
            value={topSize}
          />
        </Group>

        <Group dim={!wantsShort} label="Parte de baixo" right={short && priceLabel(short.price)}>
          <p className="text-sm font-medium text-white">{short?.name ?? "Short"}</p>
          {short && shortVariant && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Swatches
                label="Cor do short"
                onChange={(c) => {
                  touchShort();
                  setShortColor(c);
                }}
                value={shortVariant.id}
                variants={short.variants}
              />
              <span className="text-xs text-neutral-400">{shortVariant.name}</span>
            </div>
          )}
          <SubLabel>Tamanho do short</SubLabel>
          <SizePicker
            invalid={nudge > 0 && wantsShort && !shortSize}
            key={`s${nudge}`}
            label="Tamanho do short"
            onChange={(s) => {
              touchShort();
              setShortSize(s);
            }}
            sizes={short?.sizes ?? SIZES}
            value={shortSize}
          />
        </Group>

        {/* resumo + pedido (segue o modo) */}
        <div className="rounded-3xl bg-white/[0.03] p-4 ring-1 ring-white/10 sm:p-5">
          <ul className="space-y-1.5 text-sm">
            <AnimatePresence initial={false}>
              {wantsTop && (
                <SummaryRow key="top" label={top ? `${top.name} · ${topVariant?.name}` : "Camisa"} size={topSize} />
              )}
              {wantsShort && (
                <SummaryRow key="short" label={short ? `${short.name} · ${shortVariant?.name}` : "Short"} size={shortSize} />
              )}
            </AnimatePresence>
          </ul>
          <div className="mt-4 flex gap-2">
            {href ? (
              <a
                className="theme-fixed group flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-on-brand shadow-lg shadow-brand/25 transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                href={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Shirt aria-hidden className="size-4" /> {BUY_LABEL[mode]}
                <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ) : (
              <button
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-white/[0.06] text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
                onClick={() => setNudge((n) => n + 1)}
                type="button"
              >
                <Shirt aria-hidden className="size-4" /> {BUY_LABEL[mode]}
              </button>
            )}
            <button
              aria-label="Recomeçar o look"
              className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-neutral-300 ring-1 ring-white/10 transition-colors hover:text-white hover:ring-white/25 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
              onClick={reset}
              title="Recomeçar"
              type="button"
            >
              <RotateCcw className="size-4" />
            </button>
          </div>
          <p className={cn("mt-2.5 text-center text-[11px]", nudge > 0 && !ready ? "text-brand" : "text-neutral-500")}>
            {ready
              ? mode === "conjunto"
                ? "O pedido abre no WhatsApp com as duas peças, cores e tamanhos."
                : "O pedido abre no WhatsApp com a peça, a cor e o tamanho."
              : mode === "conjunto"
                ? "Escolha o tamanho da camisa e do short para garantir o conjunto."
                : `Escolha o tamanho ${mode === "camisa" ? "da camisa" : "do short"} para garantir.`}
          </p>
        </div>
      </div>
    </div>
  );
}

function Group({ label, right, dim, children }: { label: string; right?: ReactNode; dim?: boolean; children: ReactNode }) {
  return (
    <section aria-label={label} className={cn("transition-opacity duration-300", dim && "opacity-45 hover:opacity-80 focus-within:opacity-80")}>
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h3 className="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">{label}</h3>
        <span className="text-xs text-neutral-400">{dim ? "Fora do pedido · toque para incluir" : right}</span>
      </div>
      {children}
    </section>
  );
}

function SubLabel({ children }: { children: ReactNode }) {
  return <p className="mt-4 mb-2 text-[11px] font-medium text-neutral-500">{children}</p>;
}

function SummaryRow({ label, size }: { label: string; size: Size | null }) {
  return (
    <motion.li
      animate={{ opacity: 1, height: "auto" }}
      className="flex items-center justify-between gap-3 overflow-hidden"
      exit={{ opacity: 0, height: 0 }}
      initial={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25 }}
    >
      <span className="min-w-0 truncate text-neutral-300">{label}</span>
      <span className={cn("shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums", size ? "bg-brand/15 text-brand" : "bg-white/5 text-neutral-500")}>
        {size ?? "tam. —"}
      </span>
    </motion.li>
  );
}

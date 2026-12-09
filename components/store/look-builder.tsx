"use client";

import { priceLabel, Segmented, SizePicker, Swatches } from "@/components/store/controls";
import { CATEGORY_LABEL, checkoutUrl, SIZES, type Category, type Gender, type Product, type Size } from "@/config/store";
import { cn } from "@/lib/utils";
import PcvpRabbit from "@/components/site/pcvp-rabbit";
import { ArrowUpRight, RotateCcw, Shirt } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";

type TopCategory = Exclude<Category, "short">;
const TOPS: TopCategory[] = ["regata", "manga-media", "manga-longa"];

/**
 * Provador "Monte seu Look": manequim estilizado (máscara SVG em
 * `public/uniformes/manequim/`, pintado com a paleta do tema) e, por cima,
 * os recortes PNG das peças (`cutoutImage`, 600×900 no mesmo enquadre do
 * manequim). Trocar uma peça faz a nova "vestir" de cima para baixo.
 * "Garantir este conjunto" manda as duas peças + tamanhos num pedido só.
 */
export default function LookBuilder({ products }: { products: Product[] }) {
  const reduced = useReducedMotion();
  const [gender, setGender] = useState<Exclude<Gender, "unissex">>("masculino");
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

  const ready = top && short && topVariant && shortVariant && topSize && shortSize;
  const href = ready
    ? checkoutUrl([
        { product: top, variant: topVariant, size: topSize, quantity: 1 },
        { product: short, variant: shortVariant, size: shortSize, quantity: 1 },
      ])
    : null;

  const dress = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, y: -28, scale: 0.97, filter: "blur(6px)" },
        animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
        exit: { opacity: 0, y: 14, scale: 1.02, filter: "blur(4px)" },
      };

  const reset = () => {
    setTopCat("regata");
    setTopColor("laranja");
    setShortColor("preto");
    setTopSize(null);
    setShortSize(null);
  };

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
      {/* palco */}
      <div className="relative rounded-[2rem] p-px">
        <span aria-hidden className="border-beam-ring absolute inset-0 rounded-[2rem] [--beam-duration:6s]" />
        <div className="relative overflow-hidden rounded-[calc(2rem-1px)] bg-neutral-900 ring-1 ring-white/10">
          <span aria-hidden className="pointer-events-none absolute inset-x-[10%] top-[6%] h-2/3 rounded-full bg-brand/15 blur-3xl" />
          <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-white/[0.05] to-transparent" />
          <PcvpRabbit className="pointer-events-none absolute top-5 right-5 w-10 text-white/10" />
          <div aria-label={`Manequim ${gender} vestindo ${top?.name ?? ""} ${topVariant?.name ?? ""} e ${short?.name ?? ""} ${shortVariant?.name ?? ""}`} className="relative mx-auto aspect-[2/3] max-h-[min(58dvh,640px)] w-full max-w-[420px] lg:max-h-[min(72dvh,640px)]" role="img">
            <AnimatePresence initial={false}>
              <motion.div
                animate={{ opacity: 1 }}
                className="absolute inset-0 bg-neutral-700 [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain] [-webkit-mask-position:center] [-webkit-mask-repeat:no-repeat] [-webkit-mask-size:contain]"
                exit={{ opacity: 0 }}
                initial={{ opacity: 0 }}
                key={gender}
                style={{ maskImage: `url(/uniformes/manequim/${gender}.svg)`, WebkitMaskImage: `url(/uniformes/manequim/${gender}.svg)` }}
                transition={{ duration: 0.35 }}
              />
            </AnimatePresence>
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
          </div>
          <span aria-hidden className="absolute bottom-4 left-1/2 h-3 w-1/2 -translate-x-1/2 rounded-full bg-black/30 blur-md" />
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

        <Group label="Parte de cima" right={top && priceLabel(top.price)}>
          <Segmented id="look-cima" label="Parte de cima" onChange={setTopCat} options={TOPS.map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))} size="sm" value={topCat} />
          {top && topVariant && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Swatches label="Cor da camisa" onChange={setTopColor} value={topVariant.id} variants={top.variants} />
              <span className="text-xs text-neutral-400">{topVariant.name}</span>
            </div>
          )}
          <SubLabel>Tamanho da camisa</SubLabel>
          <SizePicker invalid={nudge > 0 && !topSize} key={`t${nudge}`} label="Tamanho da camisa" onChange={setTopSize} sizes={top?.sizes ?? SIZES} value={topSize} />
        </Group>

        <Group label="Parte de baixo" right={short && priceLabel(short.price)}>
          <p className="text-sm font-medium text-white">{short?.name ?? "Short"}</p>
          {short && shortVariant && (
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
              <Swatches label="Cor do short" onChange={setShortColor} value={shortVariant.id} variants={short.variants} />
              <span className="text-xs text-neutral-400">{shortVariant.name}</span>
            </div>
          )}
          <SubLabel>Tamanho do short</SubLabel>
          <SizePicker invalid={nudge > 0 && !shortSize} key={`s${nudge}`} label="Tamanho do short" onChange={setShortSize} sizes={short?.sizes ?? SIZES} value={shortSize} />
        </Group>

        {/* resumo + pedido */}
        <div className="rounded-3xl bg-white/[0.03] p-4 ring-1 ring-white/10 sm:p-5">
          <ul className="space-y-1.5 text-sm">
            <SummaryRow label={top ? `${top.name} · ${topVariant?.name}` : "Camisa"} size={topSize} />
            <SummaryRow label={short ? `${short.name} · ${shortVariant?.name}` : "Short"} size={shortSize} />
          </ul>
          <div className="mt-4 flex gap-2">
            {href ? (
              <a
                className="theme-fixed group flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-on-brand shadow-lg shadow-brand/25 transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                href={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Shirt aria-hidden className="size-4" /> Garantir este conjunto
                <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            ) : (
              <button
                className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-white/[0.06] text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
                onClick={() => setNudge((n) => n + 1)}
                type="button"
              >
                <Shirt aria-hidden className="size-4" /> Garantir este conjunto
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
            {ready ? "O pedido abre no WhatsApp com as duas peças, cores e tamanhos." : "Escolha o tamanho da camisa e do short para garantir o conjunto."}
          </p>
        </div>
      </div>
    </div>
  );
}

function Group({ label, right, children }: { label: string; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={label}>
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h3 className="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">{label}</h3>
        {right && <span className="text-xs text-neutral-400">{right}</span>}
      </div>
      {children}
    </section>
  );
}

function SubLabel({ children }: { children: React.ReactNode }) {
  return <p className="mt-4 mb-2 text-[11px] font-medium text-neutral-500">{children}</p>;
}

function SummaryRow({ label, size }: { label: string; size: Size | null }) {
  return (
    <li className="flex items-center justify-between gap-3">
      <span className="min-w-0 truncate text-neutral-300">{label}</span>
      <span className={cn("shrink-0 rounded-lg px-2 py-0.5 text-xs font-semibold tabular-nums", size ? "bg-brand/15 text-brand" : "bg-white/5 text-neutral-500")}>
        {size ?? "tam. —"}
      </span>
    </li>
  );
}

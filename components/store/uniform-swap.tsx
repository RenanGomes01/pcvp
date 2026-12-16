"use client";

import { SizePicker } from "@/components/store/controls";
import { checkoutUrl, uniformSwap, type Product, type ResolvedSwapLook, type Size } from "@/config/store";
import { cn } from "@/lib/utils";
import { ArrowUpRight, Check, MessageCircle, Rotate3d } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";

/** Duração da rajada de areia e o instante (pico) em que a foto troca. */
const GUST_MS = 720;
const PEAK_MS = 320;
/** Altura máxima do palco no desktop (px); a largura sai da proporção do PNG. */
const STAGE_H = 640;

/**
 * Vitrine de troca de uniforme. O mesmo atleta, parado na mesma pose, veste a
 * peça escolhida: ao trocar, uma rajada de areia dourada cruza o palco e a foto
 * muda no pico da rajada.
 *
 * - As 5 fotos ficam montadas e empilhadas na MESMA caixa (pré-carregadas e
 *   decodificadas): a troca é instantânea e o corpo/rosto não se movem, porque
 *   os PNGs são alinhados pixel a pixel e dividem o mesmo quadro.
 * - Com `prefers-reduced-motion`, a peça troca na hora, sem rajada.
 * - Desktop: informações à esquerda, atleta no centro, seletor vertical à
 *   direita. Celular: atleta em cima, seletor em grade de 5 e informações embaixo.
 */
export default function UniformSwap({
  looks,
  products,
  onDetails,
}: {
  looks: ResolvedSwapLook[];
  products: Product[];
  onDetails: (product: Product, color: string) => void;
}) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(0);
  const [gust, setGust] = useState(0);
  const [size, setSize] = useState<Size>("M");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  if (looks.length === 0) return null;
  const look = looks[active];
  const product = products.find((p) => p.slug === look.product);
  const variant = product?.variants.find((v) => v.id === look.color) ?? product?.variants[0];
  const sizes = product?.sizes ?? [];
  const pickedSize = sizes.includes(size) ? size : (sizes[0] ?? size);
  const href = product && variant ? checkoutUrl([{ product, variant, size: pickedSize, quantity: 1 }]) : null;
  const ratio = looks[0].ratio;

  const select = (i: number) => {
    if (i === active) return;
    setActive(i);
    window.clearTimeout(timer.current);
    if (reduced) {
      setShown(i);
      return;
    }
    setGust((g) => g + 1);
    timer.current = window.setTimeout(() => setShown(i), PEAK_MS);
  };

  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-white/[0.03] ring-1 ring-white/10">
      <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_auto_minmax(13rem,15rem)] lg:items-center lg:gap-8 lg:p-10 xl:gap-12">
        {/* ---------------------------- centro: palco ---------------------------- */}
        <div className="relative mx-auto w-[min(74vw,20rem)] sm:w-[min(52vw,22rem)] lg:order-2 lg:w-auto">
          <div
            className="relative mx-auto [container-type:inline-size] lg:h-[min(40rem,78svh)] lg:w-[calc(min(40rem,78svh)*var(--r))]"
            style={{ aspectRatio: `${ratio}`, "--r": ratio } as CSSProperties}
          >
            {/* marca d'água tipográfica e brilho da marca atrás do atleta */}
            <span
              aria-hidden
              className="pointer-events-none absolute top-[30%] left-1/2 -translate-x-1/2 -translate-y-1/2 text-[34cqw] leading-none font-black tracking-tighter text-white/[0.06] select-none"
            >
              PCVP
            </span>
            <span aria-hidden className="absolute inset-x-[8%] top-[18%] bottom-[22%] rounded-full bg-brand/25 blur-3xl dark:bg-brand/20" />
            {/* sombra desfocada separada (não é sombra na <img>, para não aparecer caixa no tema claro) */}
            <span aria-hidden className="absolute inset-x-[16%] top-[30%] bottom-[6%] rounded-[45%] bg-[rgb(90_40_0/0.16)] blur-2xl dark:bg-black/55" />

            {/* as 5 fotos empilhadas na mesma caixa; só a da vez aparece */}
            <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_76%,transparent_99%)]">
              {looks.map((l, i) => (
                <Image
                  alt={`${uniformSwap.athleteAlt} vestindo a ${l.title} ${l.colorName.toLowerCase()}`}
                  aria-hidden={i !== shown}
                  className={cn(
                    "object-cover object-top transition-opacity duration-150 ease-out motion-reduce:transition-none",
                    i === shown ? "opacity-100" : "opacity-0",
                  )}
                  fill
                  key={l.id}
                  loading="eager"
                  quality={90}
                  // largura desenhada = altura do palco × proporção do PNG (desktop) ou a largura do palco (celular)
                  sizes={`(min-width: 1024px) ${Math.ceil(STAGE_H * l.ratio)}px, (min-width: 640px) 352px, 74vw`}
                  src={l.src}
                />
              ))}
            </div>

            {gust > 0 && !reduced && <SandGust key={gust} />}
          </div>
        </div>

        {/* ------------------------- direita: seletor ------------------------- */}
        <div className="lg:order-3">
          <p className="mb-3 text-center text-xs font-medium tracking-[0.25em] text-neutral-400 uppercase lg:text-left">{uniformSwap.hint}</p>
          <ul aria-label="Escolha o uniforme" className="grid grid-cols-5 gap-2 lg:grid-cols-1 lg:gap-2.5">
            {looks.map((l, i) => {
              const on = i === active;
              return (
                <li key={l.id}>
                  <button
                    aria-label={`${l.title} ${l.colorName}`}
                    aria-pressed={on}
                    className={cn(
                      "group flex w-full flex-col items-center gap-1.5 rounded-2xl p-1.5 text-left ring-1 transition-[background-color,box-shadow] focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none lg:flex-row lg:gap-3 lg:p-2",
                      on ? "bg-brand/10 ring-brand" : "bg-white/[0.03] ring-white/10 hover:bg-white/[0.07] hover:ring-white/25",
                    )}
                    onClick={() => select(i)}
                    type="button"
                  >
                    <span className="relative block aspect-[4/5] w-full shrink-0 overflow-hidden rounded-xl bg-white/[0.04] lg:w-14">
                      <Image
                        alt=""
                        className="origin-top scale-[1.9] object-cover object-[50%_8%]"
                        fill
                        loading="eager"
                        quality={90}
                        sizes="128px"
                        src={l.src}
                      />
                    </span>
                    <span className="min-w-0 text-center lg:text-left">
                      <span className="block truncate text-[0.7rem] leading-tight font-semibold text-white lg:hidden">{l.short}</span>
                      <span className="hidden text-sm leading-tight font-semibold text-white lg:block">{l.title}</span>
                      <span className="mt-1 hidden items-center gap-1.5 text-xs text-neutral-400 lg:flex">
                        <Swatches colors={l.swatches} />
                        {l.colorName}
                      </span>
                    </span>
                    {on && <Check aria-hidden className="ml-auto hidden size-4 shrink-0 text-brand lg:block" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* ------------------------ esquerda: informações ------------------------ */}
        <div className="lg:order-1">
          {/* título fixo da seção para a hierarquia de headings; o nome da peça abaixo muda a cada troca */}
          <h2 className="sr-only" id="linha-oficial-titulo">
            Uniformes oficiais vestidos pelo atleta
          </h2>
          <p aria-live="polite" className="sr-only">
            {look.title} {look.colorName} selecionada
          </p>
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduced ? 0 : -6 }}
              initial={{ opacity: 0, y: reduced ? 0 : 8 }}
              key={look.id}
              transition={{ duration: reduced ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              <p className="mb-3 text-xs font-medium tracking-[0.3em] text-brand uppercase">
                {uniformSwap.eyebrow} · {look.line}
              </p>
              <h3 className="text-4xl leading-[0.95] font-semibold tracking-tight text-white uppercase sm:text-5xl xl:text-6xl">
                {look.title}
              </h3>
              <p className="mt-3 flex items-center gap-2 text-sm font-medium text-neutral-300">
                <Swatches colors={look.swatches} /> {look.colorName}
              </p>
              <p className="mt-4 max-w-md text-sm text-neutral-400 sm:text-base">{look.description}</p>
            </motion.div>
          </AnimatePresence>

          <ul className="mt-5 flex flex-wrap gap-2">
            {uniformSwap.perks.map((p) => (
              <li className="rounded-full bg-white/[0.05] px-3 py-1 text-xs font-medium text-neutral-300 ring-1 ring-white/10" key={p}>
                {p}
              </li>
            ))}
          </ul>

          {sizes.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-xs font-medium tracking-[0.2em] text-neutral-400 uppercase">Tamanho</p>
              <SizePicker label="Tamanho" onChange={setSize} sizes={sizes} value={pickedSize} />
            </div>
          )}

          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            {href && (
              <a
                className="theme-fixed group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand pr-4 pl-5 text-sm font-semibold text-on-brand shadow-lg shadow-brand/25 transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
                href={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <MessageCircle aria-hidden className="size-4" /> Pedir no WhatsApp · {pickedSize}
                <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </a>
            )}
            {product && (
              <button
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white/[0.05] px-5 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/[0.1] focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
                onClick={() => onDetails(product, look.color)}
                type="button"
              >
                <Rotate3d aria-hidden className="size-4" /> Ver detalhes e 3D
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Swatches({ colors }: { colors: string[] }) {
  return (
    <span aria-hidden className="flex -space-x-1">
      {colors.map((c) => (
        // contorno em rgb fixo: `black`/`white` são invertidos no tema claro e sumiriam na amostra branca
        <span className="size-3 rounded-full ring-1 ring-[rgb(0_0_0/0.35)] dark:ring-[rgb(255_255_255/0.35)]" key={c} style={{ background: c }} />
      ))}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/*                          rajada de areia (efeito)                          */
/* -------------------------------------------------------------------------- */

/** Paleta dos grãos (canais RGB): areia clara, dourado, areia queimada e um toque do laranja PCVP. */
const SAND = ["246,223,176", "236,201,138", "224,174,98", "212,146,74", "255,179,71", "255,138,61"];

type Grain = { y: number; x0: number; v: number; amp: number; freq: number; phase: number; r: number; color: string; delay: number; trail: number; alpha: number };

/**
 * Rajada de areia que cruza o palco da esquerda para a direita em `GUST_MS`:
 * uma varredura de vento quente (faixa dourada desfocada) e grãos de areia com
 * rastro que esmaece, desenhados num canvas. Monta a cada troca (`key`) e some sozinha.
 */
function SandGust() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const { width: W, height: H } = el.getBoundingClientRect();
    el.width = Math.round(W * dpr);
    el.height = Math.round(H * dpr);
    ctx.scale(dpr, dpr);

    // mais grãos em palcos maiores; a maioria fina como areia, alguns torrões maiores
    const count = Math.round(Math.min(360, Math.max(160, (W * H) / 700)));
    const grains: Grain[] = Array.from({ length: count }, () => {
      const band = Math.random() < 0.7 ? 0.15 + Math.random() * 0.7 : Math.random();
      const big = Math.random() < 0.12;
      return {
        y: band * H,
        x0: -Math.random() * W * 0.5,
        v: W * (1.4 + Math.random() * 1.4),
        amp: 3 + Math.random() * 12,
        freq: 3 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        r: big ? 1.4 + Math.random() * 1.4 : 0.4 + Math.random() * 0.9,
        color: SAND[Math.floor(Math.random() * SAND.length)],
        delay: Math.random() * 0.22,
        trail: big ? 0.008 + Math.random() * 0.01 : 0.012 + Math.random() * 0.03,
        alpha: 0.45 + Math.random() * 0.55,
      };
    });

    let raf = 0;
    const start = performance.now();
    const frame = (now: number) => {
      const t = (now - start) / GUST_MS;
      ctx.clearRect(0, 0, W, H);
      if (t >= 1) {
        setDone(true);
        return;
      }
      // envelope: entra rápido, some no fim
      const env = Math.min(1, t / 0.12) * Math.min(1, (1 - t) / 0.25);
      ctx.lineCap = "round";
      for (const g of grains) {
        const s = (t - g.delay) * (GUST_MS / 1000);
        if (s <= 0) continue;
        const x = g.x0 + g.v * s;
        if (x < -30 || x > W + 30) continue;
        const y = g.y + Math.sin(g.phase + s * g.freq) * g.amp - s * 16;
        const tail = g.v * g.trail;
        ctx.globalAlpha = g.alpha * env;
        // rastro que esmaece até a cauda + grão redondo na frente
        const grad = ctx.createLinearGradient(x - tail, y, x, y);
        grad.addColorStop(0, `rgba(${g.color},0)`);
        grad.addColorStop(1, `rgb(${g.color})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = g.r * 1.4;
        ctx.beginPath();
        ctx.moveTo(x - tail, y + Math.cos(g.phase) * 1.5);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillStyle = `rgb(${g.color})`;
        ctx.beginPath();
        ctx.arc(x, y, g.r, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (done) return null;
  return (
    <div
      aria-hidden
      className="sand-gust pointer-events-none absolute -inset-x-[12%] -inset-y-[6%] overflow-hidden"
    >
      {/* varredura de vento quente: faixa dourada desfocada cruzando o palco */}
      <span className="sand-sweep absolute inset-y-[-10%] left-0 w-[70%]" style={{ animationDuration: `${GUST_MS}ms` }} />
      <canvas className="absolute inset-0 h-full w-full" ref={canvas} />
    </div>
  );
}

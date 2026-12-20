"use client";

import type { ProductVariant, Size } from "@/config/store";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import { motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { useEffect, useRef, type PointerEvent } from "react";

/** Pílulas de escolha única com o destaque deslizando entre as opções. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  id,
  label,
  size = "md",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  /** Único por grupo na página (layoutId do destaque). */
  id: string;
  label: string;
  size?: "sm" | "md";
}) {
  const ref = useRef<HTMLDivElement>(null);
  // escolha vinda de fora (ex.: card de coleção): rola só a faixa até a opção ativa, sem mexer na página
  useEffect(() => {
    const box = ref.current;
    const el = box?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!box || !el || box.scrollWidth <= box.clientWidth) return;
    const left = el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2;
    box.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [value]);
  return (
    // uma linha só; se faltar espaço (celular), rola na horizontal em vez de quebrar
    <div
      aria-label={label}
      className="relative inline-flex max-w-full gap-1 overflow-x-auto overscroll-x-contain rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      ref={ref}
      role="radiogroup"
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            aria-checked={active}
            className={cn(
              "relative shrink-0 rounded-xl font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
              size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
              active ? "text-on-brand" : "text-neutral-300 hover:text-white",
            )}
            key={o.value}
            onClick={() => onChange(o.value)}
            role="radio"
            type="button"
          >
            {active && (
              <motion.span
                aria-hidden
                className="theme-fixed absolute inset-0 rounded-xl bg-brand shadow-md shadow-brand/30"
                layoutId={`seg-${id}`}
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Bolinhas de cor (variantes). */
export function Swatches({
  variants,
  value,
  onChange,
  label,
}: {
  variants: ProductVariant[];
  value: string;
  onChange: (id: string) => void;
  label: string;
}) {
  return (
    <div aria-label={label} className="flex flex-wrap items-center gap-2.5" role="radiogroup">
      {variants.map((v) => {
        const active = v.id === value;
        return (
          <button
            aria-checked={active}
            aria-label={`${v.name}${v.inStock ? "" : " (esgotado)"}`}
            className={cn(
              "relative grid size-9 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-neutral-950 transition-[box-shadow,transform] hover:scale-105 focus-visible:outline-none",
              active ? "ring-brand" : "ring-transparent hover:ring-white/30 focus-visible:ring-white/60",
              !v.inStock && "opacity-40",
            )}
            key={v.id}
            onClick={() => onChange(v.id)}
            role="radio"
            title={v.name}
            type="button"
          >
            <span
              aria-hidden
              className="absolute inset-0 rounded-full ring-1 ring-white/25 ring-inset"
              style={{ background: `linear-gradient(135deg, ${v.swatch} 0 62%, ${v.swatchAccent ?? v.swatch} 62% 100%)` }}
            />
            {active && <Check aria-hidden className="theme-fixed relative size-4 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]" strokeWidth={3} />}
          </button>
        );
      })}
    </div>
  );
}

/** Tamanhos PP–GG. `available` = tamanhos que a peça tem. */
export function SizePicker({
  sizes,
  available,
  value,
  onChange,
  label,
  invalid,
  disabled,
}: {
  sizes: Size[];
  available?: Size[];
  value: Size | null;
  onChange: (s: Size) => void;
  label: string;
  /** Pisca quando a pessoa tenta comprar sem escolher. */
  invalid?: boolean;
  disabled?: boolean;
}) {
  return (
    <motion.div
      animate={invalid ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
      aria-label={label}
      className="flex flex-wrap gap-2"
      role="radiogroup"
      transition={{ duration: 0.4 }}
    >
      {sizes.map((s) => {
        const active = s === value;
        const off = disabled || (available && !available.includes(s));
        return (
          <button
            aria-checked={active}
            className={cn(
              "grid h-10 min-w-11 place-items-center rounded-xl px-3 text-sm font-semibold tabular-nums ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
              active
                ? "theme-fixed bg-brand text-on-brand ring-brand"
                : invalid
                  ? "bg-brand/10 text-white ring-brand/60"
                  : "bg-white/[0.04] text-neutral-200 ring-white/10 hover:bg-white/[0.08] hover:ring-white/25",
              off && "pointer-events-none opacity-35 line-through",
            )}
            disabled={off}
            key={s}
            onClick={() => onChange(s)}
            role="radio"
            type="button"
          >
            {s}
          </button>
        );
      })}
    </motion.div>
  );
}

/**
 * Inclinação 3D suave que segue o mouse (só mouse; desliga com
 * prefers-reduced-motion). Aplique `style` no elemento e os handlers nele.
 */
export function useTilt(max = 8) {
  const reduced = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const spring = { stiffness: 220, damping: 20, mass: 0.5 };
  const rotateX = useSpring(rx, spring);
  const rotateY = useSpring(ry, spring);
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 2 * max);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 2 * max);
  };
  const onPointerLeave = () => {
    rx.set(0);
    ry.set(0);
  };
  return { style: { rotateX, rotateY, transformPerspective: 900 }, onPointerMove, onPointerLeave };
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const priceLabel = (price?: number) => (price === undefined ? "Sob consulta" : brl.format(price));

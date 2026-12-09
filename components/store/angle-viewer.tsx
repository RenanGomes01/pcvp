"use client";

import { useTilt } from "@/components/store/controls";
import type { AngleKey, ProductAngle } from "@/config/store";
import { cn } from "@/lib/utils";
import { Rotate3d } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

/** Distância (px) de arraste para avançar um ângulo. */
const STEP = 44;

const QUICK: { label: string; keys: AngleKey[] }[] = [
  { label: "Frente", keys: ["frente"] },
  { label: "Lado", keys: ["lado-dir", "lado-esq"] },
  { label: "Costas", keys: ["costas"] },
];

/**
 * "Visão 3D": gira a peça entre os ângulos cadastrados arrastando com o mouse
 * ou o dedo (horizontal; a rolagem vertical da página continua livre no
 * iPhone via `touch-action: pan-y`), pelas setas do teclado ou pelos botões
 * Frente / Lado / Costas. No hover (mouse), inclina em 3D.
 * Todas as fotos ficam empilhadas e só trocam a opacidade: sem piscar.
 */
export default function AngleViewer({
  angles,
  alt,
  className,
  illustrative,
}: {
  angles: ProductAngle[];
  alt: string;
  className?: string;
  /** Placeholder (sem foto real): mostra "Prévia ilustrativa". */
  illustrative?: boolean;
}) {
  const [index, setIndex] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; start: number } | null>(null);
  const tilt = useTilt(7);
  const n = angles.length;
  const go = (i: number) => setIndex(((i % n) + n) % n);

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (n < 2 || e.button !== 0) return;
    drag.current = { x: e.clientX, start: index };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    tilt.onPointerMove(e);
    if (!drag.current) return;
    // arrastar para a esquerda gira para a direita (como girar a peça na mão)
    go(drag.current.start - Math.round((e.clientX - drag.current.x) / STEP));
  };
  const onUp = () => {
    drag.current = null;
    setDragging(false);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(index + 1);
    else if (e.key === "ArrowLeft") go(index - 1);
    else return;
    e.preventDefault();
  };

  const current = angles[index];

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <motion.div
        aria-label={`${alt}: ${current?.label}. Arraste ou use as setas para girar.`}
        aria-roledescription="visualizador 360°"
        className={cn(
          "relative aspect-[4/5] w-full touch-pan-y overflow-hidden rounded-3xl bg-gradient-to-b from-white/[0.06] to-white/[0.02] ring-1 ring-white/10 outline-none select-none focus-visible:ring-2 focus-visible:ring-brand",
          n > 1 && (dragging ? "cursor-grabbing" : "cursor-grab"),
        )}
        onKeyDown={onKey}
        onPointerCancel={onUp}
        onPointerDown={onDown}
        onPointerLeave={() => !dragging && tilt.onPointerLeave()}
        onPointerMove={onMove}
        onPointerUp={onUp}
        role="img"
        style={dragging ? undefined : tilt.style}
        tabIndex={0}
      >
        {/* brilho de estúdio */}
        <span aria-hidden className="pointer-events-none absolute inset-x-[15%] top-[8%] h-1/2 rounded-full bg-brand/15 blur-3xl" />
        {angles.map((a, i) => (
          <Image
            alt=""
            className={cn("pointer-events-none object-contain p-[6%] transition-opacity duration-200", i === index ? "opacity-100" : "opacity-0")}
            draggable={false}
            fill
            key={a.src}
            priority={i === 0}
            sizes="(min-width: 1024px) 420px, 90vw"
            src={a.src}
          />
        ))}
        {n > 1 && (
          <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-950/70 px-2.5 py-1 text-[11px] font-medium text-neutral-200 ring-1 ring-white/10 backdrop-blur">
            <Rotate3d aria-hidden className="size-3.5 text-brand" /> {n === 2 ? "Arraste para virar" : "Arraste para girar"}
          </span>
        )}
        {illustrative && (
          <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-neutral-950/70 px-2 py-0.5 text-[10px] font-medium text-neutral-400 ring-1 ring-white/10 backdrop-blur">
            Prévia ilustrativa
          </span>
        )}
        {/* posição no giro */}
        <span aria-hidden className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {angles.map((a, i) => (
            <span className={cn("h-1.5 rounded-full transition-all duration-300", i === index ? "w-5 bg-brand" : "w-1.5 bg-white/25")} key={a.key} />
          ))}
        </span>
      </motion.div>

      <div className="flex gap-1.5" role="group" aria-label="Ângulos">
        {QUICK.map((q) => {
          const active = Boolean(current && q.keys.includes(current.key));
          // "Lado" clicado de novo alterna entre o lado direito e o esquerdo
          const want = active && q.keys.length > 1 ? q.keys[(q.keys.indexOf(current.key) + 1) % q.keys.length] : q.keys[0];
          const target = angles.findIndex((a) => a.key === want);
          if (target < 0) return null;
          return (
            <button
              aria-pressed={active}
              className={cn(
                "flex-1 rounded-xl px-3 py-2 text-xs font-semibold ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none",
                active ? "bg-brand/15 text-brand ring-brand/40" : "bg-white/[0.03] text-neutral-300 ring-white/10 hover:text-white hover:ring-white/25",
              )}
              key={q.label}
              onClick={() => go(target)}
              type="button"
            >
              {q.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

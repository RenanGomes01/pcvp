"use client";

import { useTilt } from "@/components/store/controls";
import type { AngleKey, ProductAngle } from "@/config/store";
import { cn } from "@/lib/utils";
import { Rotate3d, ZoomIn } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef, useState } from "react";

/** Rótulo curto dos botões de ângulo. */
const SHORT: Partial<Record<AngleKey, string>> = { "lado-dir": "Lado D", "lado-esq": "Lado E" };

/**
 * "Visão 3D": gira a peça entre os ângulos cadastrados (2 a 6) arrastando com
 * o mouse ou o dedo (horizontal; a rolagem vertical continua livre no iPhone
 * via `touch-action: pan-y`), pelas setas do teclado ou pelos botões de cada
 * ângulo. O arraste para dar uma volta completa tem sempre ~o mesmo
 * comprimento, com 3 ou com 5 ângulos. No hover (mouse), inclina em 3D.
 *
 * `detail`: close de detalhe (estampa do peito) fora do giro, aberto pelo
 * botão "Detalhe"; arrastar ou escolher um ângulo volta ao giro.
 * Todas as fotos ficam empilhadas e só trocam a opacidade: sem piscar.
 */
export default function AngleViewer({
  angles,
  alt,
  className,
  illustrative,
  detail,
}: {
  angles: ProductAngle[];
  alt: string;
  className?: string;
  /** Placeholder (sem foto real): mostra "Prévia ilustrativa". */
  illustrative?: boolean;
  detail?: string;
}) {
  const [index, setIndex] = useState(0);
  const [showDetail, setShowDetail] = useState(false);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ x: number; start: number } | null>(null);
  const tilt = useTilt(7);
  const n = angles.length;
  // px de arraste por ângulo: uma volta inteira ≈ 220 px
  const step = Math.min(64, Math.max(36, 220 / Math.max(n, 1)));
  const go = (i: number) => {
    setShowDetail(false);
    setIndex(((i % n) + n) % n);
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (n < 2 || e.button !== 0) return;
    drag.current = { x: e.clientX, start: index };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    tilt.onPointerMove(e);
    if (!drag.current) return;
    const delta = Math.round((e.clientX - drag.current.x) / step);
    // arrastar para a esquerda gira para a direita (como girar a peça na mão)
    if (delta !== 0 || !showDetail) go(drag.current.start - delta);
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
  const label = showDetail ? "Detalhe" : current?.label;

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <motion.div
        aria-label={n > 1 ? `${alt}: ${label}. Arraste ou use as setas para girar.` : alt}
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
            className={cn(
              "pointer-events-none object-contain p-[6%] transition-opacity duration-200 ease-out",
              !showDetail && i === index ? "opacity-100" : "opacity-0",
            )}
            draggable={false}
            fill
            key={a.src}
            priority={i === 0}
            sizes="(min-width: 1024px) 420px, 90vw"
            src={a.src}
          />
        ))}
        {detail && (
          <Image
            alt=""
            className={cn(
              "pointer-events-none object-contain transition-[opacity,scale] duration-500 ease-out",
              showDetail ? "scale-100 opacity-100" : "scale-[1.06] opacity-0",
            )}
            draggable={false}
            fill
            sizes="(min-width: 1024px) 420px, 90vw"
            src={detail}
          />
        )}
        {n > 1 && (
          <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-neutral-950/70 px-2.5 py-1 text-[11px] font-medium text-neutral-200 ring-1 ring-white/10 backdrop-blur">
            {showDetail ? (
              <>
                <ZoomIn aria-hidden className="size-3.5 text-brand" /> Detalhe · arraste para girar
              </>
            ) : (
              <>
                <Rotate3d aria-hidden className="size-3.5 text-brand" /> {n === 2 ? "Arraste para virar" : "Arraste para girar"}
              </>
            )}
          </span>
        )}
        {illustrative && (
          <span className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-neutral-950/70 px-2 py-0.5 text-[10px] font-medium text-neutral-400 ring-1 ring-white/10 backdrop-blur">
            Prévia ilustrativa
          </span>
        )}
        {/* posição no giro (+ detalhe); some com uma foto só */}
        {(n > 1 || detail) && (
          <span aria-hidden className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1.5">
            {angles.map((a, i) => (
              <span className={cn("h-1.5 rounded-full transition-all duration-300", !showDetail && i === index ? "w-5 bg-brand" : "w-1.5 bg-white/25")} key={a.key} />
            ))}
            {detail && <span className={cn("ml-1 size-2 rounded-[3px] ring-1 transition-colors duration-300", showDetail ? "bg-brand ring-brand" : "ring-white/40")} />}
          </span>
        )}
      </motion.div>

      {(n > 1 || detail) && (
        <div aria-label="Ângulos" className="flex flex-wrap gap-1.5" role="group">
          {angles.map((a, i) => (
            <AngleButton active={!showDetail && i === index} key={a.key} onClick={() => go(i)}>
              {SHORT[a.key] ?? a.label}
            </AngleButton>
          ))}
          {detail && (
            <AngleButton active={showDetail} onClick={() => setShowDetail(true)}>
              <ZoomIn aria-hidden className="size-3.5" /> Detalhe
            </AngleButton>
          )}
        </div>
      )}
    </div>
  );
}

function AngleButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      aria-pressed={active}
      className={cn(
        "inline-flex min-w-fit flex-1 items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold whitespace-nowrap ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none focus-visible:ring-inset",
        active ? "bg-brand/15 text-brand ring-brand/40" : "bg-white/[0.03] text-neutral-300 ring-white/10 hover:text-white hover:ring-white/25",
      )}
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  );
}

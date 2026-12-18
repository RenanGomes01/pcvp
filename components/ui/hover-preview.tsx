"use client";

/**
 * HoverPreview — texto com termos que mostram uma foto ao passar o mouse.
 *
 * API no estilo do "Hover Preview" do React Bits (implementação própria):
 * `content` é o texto com marcadores `{0}`, `{1}`… e `targets[i]` define o
 * termo que entra no lugar de `{i}` e a imagem exibida (rotação, deslocamento
 * em relação ao cursor, largura, borda arredondada e sombra).
 *
 * - Com mouse (`hover: hover` + `pointer: fine`) a foto segue o cursor. No
 *   toque o termo vira um botão: tocar mostra a foto junto do termo (acima,
 *   ou abaixo se não couber), tocar de novo, fora dele ou rolar a página fecha.
 * - A foto vai num portal com `position: fixed` e `pointer-events: none`,
 *   presa ao viewport: não cria rolagem horizontal nem é cortada pelo
 *   `overflow-hidden` do card. A posição é limitada às bordas da janela.
 * - Some ao sair do termo, ao rolar a página ou ao perder o foco da janela.
 */

import { cn } from "@/lib/utils";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { Fragment, type PointerEvent, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

export type HoverPreviewTarget = {
  /** Termo exibido no texto no lugar do marcador `{i}`. */
  text: string;
  /** Caminho/URL da imagem (ex.: "/gallery/lippe.png"). */
  image: string;
  alt?: string;
  /** Largura da foto em px (a altura segue a proporção). Padrão: 220. */
  width?: number;
  /** Rotação em graus. Padrão: -4. */
  rotate?: number;
  /** Deslocamento em px em relação ao cursor. Padrão: 24 / -24 (direita, acima). */
  offsetX?: number;
  offsetY?: number;
  /** Raio da borda em px. Padrão: 16. */
  radius?: number;
  /** `box-shadow` da foto. */
  shadow?: string;
};

type HoverPreviewProps = {
  content: string;
  targets: readonly HoverPreviewTarget[];
  className?: string;
  /** Classes extras para os termos com pré-visualização. */
  targetClassName?: string;
};

const MOUSE_QUERY = "(hover: hover) and (pointer: fine)";
const DEFAULTS = { width: 220, rotate: -4, offsetX: 24, offsetY: -24, radius: 16, shadow: "0 24px 60px -12px rgb(0 0 0 / 0.55)" };
const EDGE = 12;

function subscribeMouse(onChange: () => void) {
  const mq = window.matchMedia(MOUSE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
const hasMouse = () => window.matchMedia(MOUSE_QUERY).matches;
const noop = () => () => {};

/** "a {0} b {1}" → ["a ", 0, " b ", 1] */
function parse(content: string): (string | number)[] {
  return content
    .split(/(\{\d+\})/)
    .filter(Boolean)
    .map((part) => {
      const m = part.match(/^\{(\d+)\}$/);
      return m ? Number(m[1]) : part;
    });
}

export default function HoverPreview({ content, targets, className, targetClassName }: HoverPreviewProps) {
  const enabled = useSyncExternalStore(subscribeMouse, hasMouse, () => false);
  // o portal só existe no cliente (no servidor não há document.body)
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const parts = useMemo(() => parse(content), [content]);
  const [active, setActive] = useState<number | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  // posição do canto superior esquerdo da foto (mola suave atrás do cursor)
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 450, damping: 38, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 450, damping: 38, mass: 0.6 });

  const target = active !== null ? targets[active] : undefined;
  const cfg = { ...DEFAULTS, ...target };

  // pré-carrega as fotos (aparecem sem atraso no primeiro hover)
  useEffect(() => {
    if (!enabled) return;
    targets.forEach((t) => {
      const img = new Image();
      img.src = t.image;
    });
  }, [enabled, targets]);

  // toque fora de um termo fecha a foto aberta pelo toque
  useEffect(() => {
    if (enabled || active === null) return;
    const close = (e: globalThis.PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.("[data-hover-preview]")) setActive(null);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [enabled, active]);

  // rolar ou trocar de janela esconde a foto (o cursor deixa de estar "sobre" o termo)
  useEffect(() => {
    if (active === null) return;
    const hide = () => setActive(null);
    window.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("scroll", hide);
      window.removeEventListener("blur", hide);
    };
  }, [active]);

  const place = (e: PointerEvent, t: HoverPreviewTarget, jump: boolean) => {
    const c = { ...DEFAULTS, ...t };
    const h = size?.w === c.width ? size.h : c.width * 1.25;
    const nx = Math.min(Math.max(e.clientX + c.offsetX, EDGE), window.innerWidth - c.width - EDGE);
    // acima do cursor por padrão; se não couber, vai para baixo
    let ny = e.clientY + c.offsetY - h;
    if (ny < EDGE) ny = Math.min(e.clientY - c.offsetY, window.innerHeight - h - EDGE);
    x.set(nx);
    y.set(ny);
    if (jump) {
      sx.jump(nx);
      sy.jump(ny);
    }
  };

  /** Toque: foto centralizada no termo, acima dele (ou abaixo, se não couber), sem passar das bordas. */
  const placeAt = (rect: DOMRect, t: HoverPreviewTarget) => {
    const c = { ...DEFAULTS, ...t };
    const w = Math.min(c.width, window.innerWidth - EDGE * 2);
    const h = size?.w === w ? size.h : w * 1.25;
    const nx = Math.min(Math.max(rect.left + rect.width / 2 - w / 2, EDGE), window.innerWidth - w - EDGE);
    let ny = rect.top - h - 12;
    if (ny < EDGE) ny = Math.min(rect.bottom + 12, window.innerHeight - h - EDGE);
    x.set(nx);
    y.set(ny);
    sx.jump(nx);
    sy.jump(ny);
  };
  const toggle = (el: HTMLElement, part: number, t: HoverPreviewTarget) => {
    if (active === part) return setActive(null);
    // termo quebrado em duas linhas: ancora na primeira linha
    placeAt(el.getClientRects()[0] ?? el.getBoundingClientRect(), t);
    setActive(part);
  };
  const width = enabled ? cfg.width : Math.min(cfg.width, typeof window === "undefined" ? cfg.width : window.innerWidth - EDGE * 2);

  return (
    <span className={className}>
      {parts.map((part, i) => {
        if (typeof part === "string") return <Fragment key={i}>{part}</Fragment>;
        const t = targets[part];
        if (!t) return <Fragment key={i}>{`{${part}}`}</Fragment>;
        const termClass = cn(
          "font-medium text-neutral-200 underline decoration-brand/50 decoration-dotted decoration-2 underline-offset-4 transition-colors",
          enabled && "cursor-default hover:text-white hover:decoration-brand",
          targetClassName
        );
        if (!enabled)
          return (
            // span (não <button>): um botão vira bloco em linha e quebraria o parágrafo quando o termo ocupa duas linhas
            <span
              aria-expanded={active === part}
              className={cn(termClass, "cursor-pointer rounded-sm focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none", active === part && "text-white decoration-brand")}
              data-hover-preview=""
              key={i}
              onClick={(e) => toggle(e.currentTarget, part, t)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                toggle(e.currentTarget, part, t);
              }}
              role="button"
              tabIndex={0}
              title="Ver foto"
            >
              {t.text}
            </span>
          );
        return (
          <span
            className={termClass}
            key={i}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              place(e, t, true);
              setActive(part);
            }}
            onPointerLeave={() => setActive(null)}
            onPointerMove={(e) => e.pointerType === "mouse" && place(e, t, false)}
          >
            {t.text}
          </span>
        );
      })}

      {mounted &&
        createPortal(
          <AnimatePresence>
            {target && (
              <motion.div
                animate={{ opacity: 1, scale: 1, rotate: cfg.rotate }}
                aria-hidden
                className="pointer-events-none fixed top-0 left-0 z-50 overflow-hidden"
                exit={{ opacity: 0, scale: 0.85, rotate: 0 }}
                initial={{ opacity: 0, scale: 0.85, rotate: 0 }}
                key={target.image}
                style={{ x: sx, y: sy, width, borderRadius: cfg.radius, boxShadow: cfg.shadow }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  alt={target.alt ?? ""}
                  className="block h-auto w-full"
                  onLoad={(e) => setSize({ w: width, h: (width * e.currentTarget.naturalHeight) / e.currentTarget.naturalWidth })}
                  src={target.image}
                />
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </span>
  );
}

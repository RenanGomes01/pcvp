import PcvpRabbit from "@/components/site/pcvp-rabbit";
import { black, dotsBlack, dotsOrange, orangeBack, orangeLow, orangeTop } from "@/components/site/slogan-brush";
import type { CSSProperties, ReactNode } from "react";

const ORANGE = "#ff6a00";
const INK = "#0a0a0a";

/** Atraso (s) de cada camada na entrada: pincelada laranja → preta → riscos → respingos → coelho → texto. */
const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/**
 * Selo do slogan oficial do CT, todo em código: coelho do PCVP em cima, pincelada
 * preta com bordas laranja (cerdas, riscos e respingos) e as duas linhas do slogan
 * inclinadas por cima, como na arte oficial.
 *
 * Escala pela largura do próprio bloco (`@container` + `cqw`), então não quebra
 * linha nem vaza em nenhuma tela. A pincelada "se pinta" só na entrada da página
 * (animações CSS de uma vez, sem repetir em hover/rolagem); com
 * `prefers-reduced-motion` as animações são desligadas e o selo já aparece pronto.
 */
export default function HeroSlogan({ line1, line2 }: { line1: string; line2: string }) {
  return (
    <div className="slogan relative mx-auto w-[min(100%,56rem)] [container-type:inline-size]">
      {/* contorno branco de adesivo (dilata a silhueta; fecha os vãos finos da bola do coelho) */}
      <svg aria-hidden className="absolute h-0 w-0">
        <filter colorInterpolationFilters="sRGB" id="slogan-sticker">
          <feMorphology in="SourceAlpha" operator="dilate" radius="3" result="grow" />
          <feFlood floodColor="#ffffff" />
          <feComposite in2="grow" operator="in" result="edge" />
          <feMerge>
            <feMergeNode in="edge" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>
      <div className="relative aspect-[1000/540] w-full">
        {/* coelho (emblema) apoiado em cima da pincelada, com contorno branco de adesivo */}
        <div aria-hidden className="slogan-hop absolute top-0 left-[10%] w-[40%]" style={delay(0.55)}>
          <PcvpRabbit className="slogan-sticker w-full text-[#ff6a00]" />
        </div>

        {/* pincelada: cada camada é um SVG que se revela da esquerda para a direita */}
        <div aria-hidden className="absolute inset-x-0 top-[38.5%] aspect-[1000/320]">
          <Layer className="slogan-wipe slogan-sticker" style={delay(0.1)}>
            <path d={orangeBack} fill={ORANGE} />
          </Layer>
          <Layer className="slogan-wipe" style={delay(0.3)}>
            <path d={orangeTop} fill={ORANGE} />
            <path d={black} fill={INK} />
          </Layer>
          <Layer className="slogan-wipe" style={delay(0.62)}>
            <path d={orangeLow} fill={ORANGE} opacity={0.92} />
          </Layer>
          <Layer>
            {dotsOrange.map(([x, y, r], i) => (
              <circle className="slogan-pop" cx={x} cy={y} fill={ORANGE} key={`o${i}`} r={r} style={delay(0.7 + (i % 6) * 0.05)} />
            ))}
            {dotsBlack.map(([x, y, r], i) => (
              <circle className="slogan-pop" cx={x} cy={y} fill={INK} key={`b${i}`} r={r} style={delay(0.75 + (i % 4) * 0.05)} />
            ))}
          </Layer>
        </div>

        {/* texto do slogan, centrado na faixa preta e inclinado como ela */}
        <h1 className="absolute inset-x-0 top-[70%] flex -translate-y-1/2 -rotate-[2.6deg] flex-col items-center font-brush leading-[0.92] whitespace-nowrap uppercase">
          <span
            className="slogan-in -skew-x-[8deg] text-[7.6cqw] tracking-[0.02em] text-white [paint-order:stroke_fill] [-webkit-text-stroke:0.07em_#0a0a0a]"
            style={delay(0.75)}
          >
            {line1}
          </span>
          <span
            className="slogan-in slogan-punch -skew-x-[8deg] text-[10.6cqw] tracking-[0.01em] text-[#ff6a00] [paint-order:stroke_fill] [text-shadow:0.035em_0.05em_0_#0a0a0a] [-webkit-text-stroke:0.1em_#0a0a0a]"
            style={delay(0.95)}
          >
            {line2}
          </span>
        </h1>
      </div>
    </div>
  );
}

function Layer({ children, className, style }: { children: ReactNode; className?: string; style?: CSSProperties }) {
  return (
    <div className={`absolute inset-0 ${className ?? ""}`} style={style}>
      <svg className="h-full w-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 1000 320">
        {children}
      </svg>
    </div>
  );
}

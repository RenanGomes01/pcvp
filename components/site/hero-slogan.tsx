import PcvpRabbit from "@/components/site/pcvp-rabbit";
import { dotsInk, dotsOrange } from "@/components/site/slogan-brush";
import Image from "next/image";
import type { CSSProperties } from "react";

/** Atraso (s) de cada camada na entrada: moldura laranja → núcleo preto → fios → respingos → coelho → texto. */
const delay = (s: number) => ({ "--d": `${s}s` }) as CSSProperties;

/** Camadas da pincelada (SVG vetorial gerado por `scripts/slogan-pincel.py`), de baixo para cima. */
const LAYERS = [
  { src: "/slogan/pincel-laranja.svg", d: 0.05 },
  { src: "/slogan/pincel-preto.svg", d: 0.3 },
  { src: "/slogan/pincel-fios.svg", d: 0.6 },
];

/**
 * Selo do slogan oficial do CT, todo em código, seguindo a arte oficial:
 * coelho do PCVP pequeno no canto superior esquerdo, apoiado na pincelada; faixa
 * preta inclinada com moldura laranja/amarelada de pincel seco e respingos; e o
 * slogan em letra de pincel (Knewave): "DE SUOR E AREIA" branco em cima e
 * "LEVANTAMOS GIGANTES" laranja com contorno preto ocupando a faixa inteira.
 * Um contorno branco de adesivo envolve o conjunto (`.slogan-sticker`).
 *
 * Escala pela largura do próprio bloco (`@container` + `cqw`): não quebra linha
 * nem vaza em nenhuma tela. A pincelada "se pinta" só na entrada da página
 * (animações CSS de uma vez, sem repetir em hover/rolagem); com
 * `prefers-reduced-motion` as animações são desligadas e o selo já aparece pronto.
 */
export default function HeroSlogan({ line1, line2 }: { line1: string; line2: string }) {
  return (
    <div className="slogan relative mx-auto w-[min(100%,54rem)] [container-type:inline-size]">
      {/* contorno de adesivo: dilata a silhueta com cantos redondos (blur + limiar) */}
      <svg aria-hidden className="absolute h-0 w-0">
        <filter colorInterpolationFilters="sRGB" id="slogan-sticker">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.2" />
          <feComponentTransfer result="grow">
            <feFuncA intercept="-0.4" slope="12" type="linear" />
          </feComponentTransfer>
          <feFlood floodColor="#ffffff" />
          <feComposite in2="grow" operator="in" />
          <feMerge>
            <feMergeNode />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>

      <div className="slogan-sticker relative aspect-[1000/560] w-full">
        {/* coelho pequeno, no canto superior esquerdo, com os pés atrás da faixa */}
        <div aria-hidden className="slogan-hop absolute top-0 left-[3%] w-[30%]" style={delay(0.55)}>
          <PcvpRabbit className="w-full text-[#ff6a00]" />
        </div>

        {/* pincelada: cada camada se revela da esquerda para a direita, com borda suave */}
        <div aria-hidden className="absolute inset-x-0 top-[20%] aspect-[1000/440]">
          {LAYERS.map((l) => (
            <div className="slogan-wipe absolute inset-0" key={l.src} style={delay(l.d)}>
              <Image alt="" className="object-fill" fetchPriority="high" fill loading="eager" sizes="(min-width: 54rem) 54rem, 100vw" src={l.src} />
            </div>
          ))}
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 1000 440">
            {dotsOrange.map(([x, y, r], i) => (
              <circle className="slogan-pop" cx={x} cy={y} fill="#ff6a00" key={`o${i}`} r={r} style={delay(0.7 + (i % 6) * 0.05)} />
            ))}
            {dotsInk.map(([x, y, r], i) => (
              <circle className="slogan-pop" cx={x} cy={y} fill="#0a0a0a" key={`k${i}`} r={r} style={delay(0.75 + (i % 4) * 0.05)} />
            ))}
          </svg>
        </div>

        {/* slogan: mesma inclinação da faixa; linha de cima recuada, a de baixo ocupa a faixa toda */}
        <h1 className="absolute top-[59.3%] left-[4%] flex w-[92cqw] -translate-y-1/2 -rotate-[4.3deg] flex-col items-start font-brush leading-[0.9] whitespace-nowrap uppercase">
          <span
            className="slogan-in ml-[13cqw] origin-left [transform:skewX(-6deg)_scaleX(0.92)] text-[6.5cqw] tracking-[0.05em] text-white [text-shadow:0.03em_0.04em_0_#0a0a0a]"
            style={delay(0.75)}
          >
            {line1}
          </span>
          <span
            className="slogan-in slogan-punch origin-left [transform:skewX(-6deg)_scaleX(0.92)] text-[9.3cqw] text-[#ff6a00] [paint-order:stroke_fill] [text-shadow:0.04em_0.06em_0_#0a0a0a] [-webkit-text-stroke:0.1em_#0a0a0a]"
            style={delay(0.95)}
          >
            {line2}
          </span>
        </h1>
      </div>
    </div>
  );
}

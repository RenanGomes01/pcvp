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
 * preta inclinada e ESCALONADA (curta em cima, larga embaixo, acompanhando as
 * linhas) com moldura laranja/amarelada de pincel seco e respingos; e o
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

      {/*
        Medidas em unidades de 1/1000 da largura, tiradas de `public/pcvp.png`:
        selo 1000×525; pincelada 1000×360 começando em y=163; centro da linha 1
        em (446, 283) e da linha 2 em (511, 368), ambas inclinadas −4° com a faixa.
      */}
      <div className="slogan-sticker relative aspect-[1000/525] w-full">
        {/* coelho pequeno, no canto superior esquerdo, com os pés atrás da faixa */}
        <div aria-hidden className="slogan-hop absolute top-[4%] left-[3%] w-[30%]" style={delay(0.55)}>
          <PcvpRabbit className="w-full text-[#ff6a00]" />
        </div>

        {/* pincelada escalonada: cada camada se revela da esquerda para a direita, com borda suave */}
        <div aria-hidden className="absolute inset-x-0 top-[31.05%] aspect-[1000/360]">
          {LAYERS.map((l) => (
            <div className="slogan-wipe absolute inset-0" key={l.src} style={delay(l.d)}>
              <Image alt="" className="object-fill" fetchPriority="high" fill loading="eager" sizes="(min-width: 54rem) 54rem, 100vw" src={l.src} />
            </div>
          ))}
          <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox="0 0 1000 360">
            {dotsOrange.map(([x, y, r], i) => (
              <circle className="slogan-pop" cx={x} cy={y} fill="#ff6a00" key={`o${i}`} r={r} style={delay(0.7 + (i % 6) * 0.05)} />
            ))}
            {dotsInk.map(([x, y, r], i) => (
              <circle className="slogan-pop" cx={x} cy={y} fill="#0a0a0a" key={`k${i}`} r={r} style={delay(0.75 + (i % 4) * 0.05)} />
            ))}
          </svg>
        </div>

        {/* slogan: linha de cima no degrau curto da faixa, a de baixo (maior) na parte larga */}
        <h1 className="font-brush leading-none whitespace-nowrap uppercase">
          <span
            className="slogan-in absolute top-[53.9%] left-[44.6%] [transform:translate(-50%,-50%)_rotate(-4deg)_skewX(-6deg)] text-[7.6cqw] tracking-[0.02em] text-white [text-shadow:0.03em_0.04em_0_#0a0a0a]"
            style={delay(0.75)}
          >
            {line1}
          </span>{" "}
          <span
            className="slogan-in slogan-punch absolute top-[70.1%] left-[51.1%] [transform:translate(-50%,-50%)_rotate(-4deg)_skewX(-6deg)_scaleX(0.78)] text-[11.2cqw] text-[#ff6a00] [paint-order:stroke_fill] [text-shadow:0.04em_0.06em_0_#0a0a0a] [-webkit-text-stroke:0.1em_#0a0a0a]"
            style={delay(0.95)}
          >
            {line2}
          </span>
        </h1>
      </div>
    </div>
  );
}

"use client";

import HeroSlogan from "@/components/site/hero-slogan";
import { CtaButton } from "@/components/site/navbar";
import { siteConfig } from "@/config/site";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";

/** Mínimo de logos em cada metade do marquee: com poucos patrocinadores a lista se repete para cobrir telas largas sem buraco. */
const MARQUEE_MIN_ITEMS = 8;

/** Entrada suave; com movimento reduzido (`reduced`) o elemento já nasce no lugar. */
const fadeUp = (delay: number, reduced: boolean | null) => ({
  initial: reduced ? (false as const) : { opacity: 0, y: 24 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] as const },
});

/**
 * Primeira tela da home no padrão de clube: foto real do time em tela cheia,
 * véu escuro/quente para o contraste (igual nos temas claro e escuro, por isso
 * `theme-fixed`), o selo oficial com a entrada laranja → preto → coelho → texto
 * sobre a areia (abaixo dos rostos), a linha de identificação, os botões e a
 * faixa laranja de patrocinadores na base. Rolagem nativa, sem efeitos presos
 * ao scroll.
 *
 * Enquadramento: no celular a foto ocupa os ~72% de cima (grupo quase inteiro)
 * e se funde no escuro, onde ficam selo e botões. No desktop é limitada pela largura e `object-position`
 * desce o corte para os rostos ficarem abaixo da navbar e a areia livre
 * embaixo; em telas bem largas (≥ 2:1) o ponto sobe para não cortar cabeças.
 */
export default function Hero() {
  const reduced = useReducedMotion();
  const { hero } = siteConfig;

  return (
    <section
      className="theme-fixed relative mr-[calc(0.375rem+env(safe-area-inset-right,0px))] ml-[calc(0.375rem+env(safe-area-inset-left,0px))] flex min-h-[calc(100svh-0.375rem)] flex-col overflow-hidden rounded-b-[1.75rem] bg-[#0a0603] sm:mr-[calc(0.5rem+env(safe-area-inset-right,0px))] sm:ml-[calc(0.5rem+env(safe-area-inset-left,0px))] sm:min-h-[calc(100svh-0.5rem)] sm:rounded-b-[2.5rem]"
      id="inicio"
    >
      <div className="relative flex flex-1 flex-col">
        {/* no celular a foto ocupa a parte de cima e se funde no escuro da base (selo e botões
            ficam abaixo dos rostos em qualquer altura de tela); no desktop cobre a área toda */}
        <div className="absolute inset-x-0 top-0 bottom-[28%] lg:bottom-0">
          <Image
            alt={hero.photo.alt}
            className="object-cover object-[50%_72%] [@media(min-aspect-ratio:2/1)]:object-[50%_50%]"
            fill
            priority
            quality={90}
            // no celular a foto é limitada pela altura e fica mais larga que a tela (~1 × altura da tela)
            sizes="(max-aspect-ratio: 1/1) 100vh, 100vw"
            src={hero.photo.src}
          />
          {/* véu: escurece o topo (navbar) e a base (selo e botões), com um tom quente leve no meio */}
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_6_3/0.55)_0%,rgb(10_6_3/0.08)_22%,rgb(40_16_0/0.12)_48%,rgb(10_6_3/0.72)_74%,rgb(10_6_3)_100%)] lg:bg-[linear-gradient(180deg,rgb(10_6_3/0.55)_0%,rgb(10_6_3/0.08)_22%,rgb(40_16_0/0.12)_48%,rgb(10_6_3/0.72)_74%,rgb(10_6_3/0.92)_100%)]"
          />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-[1680px] flex-1 flex-col items-center justify-end px-5 pt-[calc(8rem+env(safe-area-inset-top,0px))] pb-8 text-center sm:px-8 sm:pb-12 lg:flex-row lg:items-end lg:justify-start lg:gap-12 lg:px-12 lg:pb-14 lg:text-left xl:px-16">
          <div className="w-[min(88vw,24rem)] sm:w-[min(70vw,28rem)] lg:w-[min(32rem,36vw)] lg:shrink-0">
            <HeroSlogan line1={hero.titleLine1} line2={hero.titleLine2} />
          </div>

          <div className="mt-5 flex flex-col items-center lg:mt-0 lg:mb-[4%] lg:items-start">
            <motion.p
              {...fadeUp(1.5, reduced)}
              className="max-w-md text-sm font-medium tracking-[0.18em] text-balance text-white uppercase [text-shadow:0_1px_12px_rgb(0_0_0/0.6)] sm:text-base lg:max-w-sm"
            >
              {hero.tagline}
            </motion.p>
            <motion.div {...fadeUp(1.6, reduced)} className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
              <CtaButton href={hero.cta.href} label={hero.cta.label} />
              <a
                className="inline-flex h-11 items-center rounded-xl px-5 text-sm font-medium text-white ring-1 ring-white/45 backdrop-blur-sm transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none sm:h-12"
                href={hero.secondary.href}
              >
                {hero.secondary.label}
              </a>
            </motion.div>
          </div>
        </div>
      </div>

      {/* faixa laranja de patrocinadores na base da primeira tela */}
      <div className="relative z-10 bg-brand py-5 sm:py-6">
        <SponsorsMarquee />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * Marquee infinito (CSS puro): lista duplicada deslocando -50%, bordas com máscara.
 * Os logos já são PNGs brancos com fundo transparente (ver `siteConfig.sponsors`),
 * então ficam uniformes sobre o laranja do hero sem filtro em CSS.
 */
function SponsorsMarquee() {
  const sponsors = siteConfig.sponsors;
  const repeat = Math.max(1, Math.ceil(MARQUEE_MIN_ITEMS / sponsors.length));
  const half = Array.from({ length: repeat }, () => sponsors).flat();
  return (
    <div
      aria-label="Patrocinadores e apoiadores"
      className="group relative overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_15%,black_85%,transparent)]"
      role="region"
    >
      <ul className="flex w-max animate-marquee items-center group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {[...half, ...half].map((s, i) => (
          <li
            // só a primeira volta é lida por leitores de tela; as repetições são decorativas
            aria-hidden={i >= sponsors.length}
            className="flex shrink-0 items-center px-8 sm:px-12"
            key={`${s.logo}-${i}`}
          >
            <Image
              alt={s.name}
              className="h-9 w-auto opacity-90 drop-shadow-[0_1px_6px_rgb(0_0_0/0.18)] transition-opacity group-hover:opacity-100 sm:h-11"
              height={s.height}
              // largura exibida na maior altura (h-11 = 44px); o next/image multiplica pela densidade da tela
              sizes={`${Math.ceil((s.width * 44) / s.height)}px`}
              src={s.logo}
              title={s.name}
              width={s.width}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

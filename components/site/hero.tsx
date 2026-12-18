"use client";

import HeroSlogan from "@/components/site/hero-slogan";
import { CtaButton } from "@/components/site/navbar";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { ArrowRight } from "lucide-react";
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
 * Primeira tela da home, dentro de um "frame" arredondado: textura abstrata
 * laranja/amarela (clara no tema claro, escura com brasas no escuro — ver
 * `.hero-texture`), o selo oficial pincelado com o coelho (`HeroSlogan`, com a
 * entrada laranja → preto → coelho → texto), a linha de identificação do CT, o
 * botão principal e o marquee de patrocinadores no "chão" laranja.
 * Sem efeitos presos à rolagem: a página rola de forma nativa.
 */
export default function Hero() {
  const reduced = useReducedMotion();
  const { hero } = siteConfig;

  return (
    <section
      className="theme-fixed relative mr-[calc(0.375rem+env(safe-area-inset-right,0px))] ml-[calc(0.375rem+env(safe-area-inset-left,0px))] flex min-h-[calc(100svh-0.375rem)] flex-col overflow-hidden rounded-b-[1.75rem] sm:mr-[calc(0.5rem+env(safe-area-inset-right,0px))] sm:ml-[calc(0.5rem+env(safe-area-inset-left,0px))] sm:min-h-[calc(100svh-0.5rem)] sm:rounded-b-[2.5rem]"
      id="inicio"
    >
      <div aria-hidden className="absolute inset-0">
        <div className="hero-texture absolute inset-0" />
        <div className="hero-dither absolute inset-0" />
      </div>

      <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pt-[calc(7.5rem+env(safe-area-inset-top,0px))] pb-12 text-center sm:pt-[calc(9rem+env(safe-area-inset-top,0px))] sm:pb-16">
        <motion.span
          {...fadeUp(0.2, reduced)}
          className="mb-5 inline-flex items-center gap-2 rounded-full border border-neutral-900/10 bg-white/70 px-4 py-1.5 text-sm text-neutral-800 shadow-sm backdrop-blur sm:mb-6 dark:border-white/10 dark:bg-white/10 dark:text-neutral-100"
        >
          {hero.badge} <span className="text-brand">✦</span>
        </motion.span>

        <HeroSlogan line1={hero.titleLine1} line2={hero.titleLine2} />

        <motion.p
          {...fadeUp(1.5, reduced)}
          className="mt-4 max-w-xl text-sm font-medium tracking-[0.18em] text-balance text-neutral-800 uppercase sm:mt-6 sm:text-base lg:max-w-none lg:whitespace-nowrap dark:text-neutral-200"
        >
          {hero.tagline}
        </motion.p>

        <motion.div {...fadeUp(1.6, reduced)} className="mt-7 sm:mt-9">
          <CtaButton className="dark:bg-white dark:text-neutral-950" href={hero.cta.href} label={hero.cta.label} variant="dark" />
        </motion.div>
      </div>

      {/* chão laranja + marquee de patrocinadores */}
      <div className="hero-ground relative z-10 pt-10 pb-10 sm:pt-14 sm:pb-14">
        <SponsorsMarquee />
      </div>
    </section>
  );
}

/**
 * Faixa logo após a primeira tela (Opção B, "selo fixo na coluna").
 * Desktop: o selo em tamanho menor fica preso (`position: sticky`) na coluna
 * esquerda como assinatura, enquanto os 3 blocos curtos passam na coluna
 * direita; quando os blocos acabam, o selo segue com a página. Rolagem nativa,
 * nada é segurado.
 * Celular: sem sticky e sem selo repetido (o do hero está logo acima); os
 * blocos vêm empilhados, com entrada suave. Movimento reduzido: tudo pronto.
 */
export function HeroIntro() {
  const reduced = useReducedMotion();
  const { hero, intro } = siteConfig;
  const reveal = (i: number) =>
    reduced
      ? {}
      : {
          initial: { opacity: 0, y: 24 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-12% 0px" },
          transition: { duration: 0.7, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <section aria-labelledby="resumo-titulo" className="mx-auto w-full max-w-[1680px] scroll-mt-24 px-5 py-16 sm:px-8 sm:py-24 lg:px-12 xl:px-16" id="resumo">
      <h2 className="sr-only" id="resumo-titulo">
        {intro.title}
      </h2>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16 xl:gap-24">
        {/* assinatura: só no desktop, presa enquanto os blocos passam */}
        <div className="hidden lg:block">
          <div className="sticky top-[calc(50svh-9rem)]">
            {/* theme-fixed: o texto branco do selo não pode ser invertido pelo tema claro */}
            <HeroSlogan className="theme-fixed mx-0 w-full max-w-[30rem]" line1={hero.titleLine1} line2={hero.titleLine2} signature />
          </div>
        </div>

        <div className="flex flex-col gap-6 sm:gap-8 lg:gap-0">
          {/* 1 · quem somos */}
          <motion.article {...reveal(0)} className="lg:flex lg:min-h-[62svh] lg:flex-col lg:justify-center">
            <h3 className="mb-5 text-xs font-medium tracking-[0.3em] text-brand uppercase">{intro.about.eyebrow}</h3>
            <div className="space-y-4 text-2xl leading-snug font-semibold tracking-tight text-white sm:text-3xl xl:text-4xl">
              {intro.about.lines.map((line, i) => (
                <p className={cn(i > 0 && "text-neutral-400")} key={line}>
                  {line}
                </p>
              ))}
            </div>
          </motion.article>

          {/* 2 · em números */}
          <motion.article {...reveal(1)} className="lg:flex lg:min-h-[62svh] lg:flex-col lg:justify-center">
            <h3 className="mb-5 text-xs font-medium tracking-[0.3em] text-brand uppercase">{intro.numbers.eyebrow}</h3>
            <ul className="grid gap-px overflow-hidden rounded-3xl bg-white/10 ring-1 ring-white/10 sm:grid-cols-2">
              {intro.numbers.items.map((item) => {
                const [before, after] = item.text.split(item.highlight);
                return (
                  <li className="bg-neutral-950 p-6 text-lg leading-snug text-neutral-400 sm:p-8 sm:text-xl" key={item.text}>
                    {before}
                    <strong className="font-semibold text-white">{item.highlight}</strong>
                    {after}
                  </li>
                );
              })}
            </ul>
          </motion.article>

          {/* 3 · por perfil de visitante */}
          <motion.article {...reveal(2)} className="lg:flex lg:min-h-[62svh] lg:flex-col lg:justify-center">
            <h3 className="mb-5 text-xs font-medium tracking-[0.3em] text-brand uppercase">{intro.paths.eyebrow}</h3>
            <ul className="divide-y divide-white/10 border-y border-white/10">
              {intro.paths.items.map((item) => (
                <li key={item.href}>
                  <a
                    className="group flex items-center justify-between gap-4 py-5 focus-visible:outline-none sm:py-6"
                    href={item.href}
                  >
                    <span>
                      <span className="block text-sm text-neutral-400 sm:text-base">{item.question}</span>
                      <span className="mt-1 block text-xl font-semibold tracking-tight text-white transition-colors group-hover:text-brand group-focus-visible:text-brand sm:text-2xl">
                        {item.label}
                      </span>
                    </span>
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/5 text-white ring-1 ring-white/10 transition-colors group-hover:bg-brand group-hover:text-on-brand group-focus-visible:bg-brand group-focus-visible:text-on-brand">
                      <ArrowRight aria-hidden className="size-5" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </motion.article>
        </div>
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

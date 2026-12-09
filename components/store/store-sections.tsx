"use client";

import PcvpRabbit from "@/components/site/pcvp-rabbit";
import Catalog from "@/components/store/catalog";
import LookBuilder from "@/components/store/look-builder";
import { storeConfig, type ModelPhoto, type Product } from "@/config/store";
import { ArrowDownRight, Rotate3d, Shirt, ShoppingBag } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      transition={{ duration: 0.7, delay, ease }}
      viewport={{ once: true, margin: "-60px" }}
      whileInView={{ opacity: 1, y: 0 }}
    >
      {children}
    </motion.div>
  );
}

const wrap = "mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-12 xl:px-16";

/** Abertura da loja. */
export function StoreHero() {
  const { eyebrow, title, accent, description } = storeConfig;
  return (
    <section className={`${wrap} relative pt-32 pb-12 sm:pt-40 sm:pb-16`} id="inicio">
      <span aria-hidden className="pointer-events-none absolute top-24 right-[8%] size-72 rounded-full bg-brand/15 blur-3xl" />
      <motion.div animate={{ opacity: 1, y: 0 }} className="relative max-w-3xl" initial={{ opacity: 0, y: 24 }} transition={{ duration: 0.8, ease }}>
        <p className="mb-4 inline-flex items-center gap-2 text-xs font-medium tracking-[0.3em] text-brand uppercase">
          <ShoppingBag aria-hidden className="size-3.5" /> {eyebrow}
        </p>
        <h1 className="text-5xl font-semibold tracking-tight text-white sm:text-7xl">
          {title} <span className="font-serif font-normal text-brand italic">{accent}</span>
        </h1>
        <p className="mt-5 max-w-xl text-base text-neutral-400 sm:text-lg">{description}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <HeroLink href="#uniformes" icon={<Rotate3d className="size-4" />} label="Ver uniformes" primary />
          <HeroLink href="#provador" icon={<Shirt className="size-4" />} label="Monte seu look" />
        </div>
      </motion.div>
      <motion.span
        animate={{ opacity: 1, rotate: -8, y: 0 }}
        aria-hidden
        className="pointer-events-none absolute right-[6%] bottom-4 hidden text-white/[0.06] lg:block"
        initial={{ opacity: 0, rotate: 0, y: 20 }}
        transition={{ duration: 1, delay: 0.2, ease }}
      >
        <PcvpRabbit className="w-72" />
      </motion.span>
    </section>
  );
}

function HeroLink({ href, label, icon, primary }: { href: string; label: string; icon: ReactNode; primary?: boolean }) {
  return (
    <a
      className={
        primary
          ? "theme-fixed group inline-flex h-12 items-center gap-2 rounded-xl bg-brand pr-3 pl-5 text-sm font-semibold text-on-brand shadow-lg shadow-brand/25 transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
          : "group inline-flex h-12 items-center gap-2 rounded-xl bg-white/[0.05] pr-3 pl-5 text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
      }
      href={href}
    >
      {icon} {label}
      <ArrowDownRight aria-hidden className="size-4 transition-transform duration-300 group-hover:-rotate-45" />
    </a>
  );
}

function SectionTitle({ eyebrow, title, description }: { eyebrow: string; title: ReactNode; description: string }) {
  return (
    <Reveal className="mb-10 max-w-2xl">
      <p className="mb-3 text-xs font-medium tracking-[0.3em] text-brand uppercase">{eyebrow}</p>
      <h2 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">{title}</h2>
      <p className="mt-4 text-neutral-400">{description}</p>
    </Reveal>
  );
}

export function StoreCatalog({ products }: { products: Product[] }) {
  return (
    <section className={`${wrap} scroll-mt-24 py-12 sm:py-16`} id="uniformes">
      <SectionTitle
        description="Toque em uma peça para girar em 360°, escolher a cor e o tamanho."
        eyebrow="Uniformes oficiais"
        title={
          <>
            Feitos para a <span className="font-serif font-normal italic">areia</span>
          </>
        }
      />
      <Reveal>
        <Catalog products={products} />
      </Reveal>
    </section>
  );
}

export function StoreLookBuilder({ products, models }: { products: Product[]; models: ModelPhoto[] }) {
  return (
    <section className={`${wrap} scroll-mt-24 py-16 sm:py-24`} id="provador">
      <SectionTitle
        description="Escolha a linha, a camisa e o short e veja o look montado na hora, de frente e de costas. Use Conjunto, Só Camisa ou Só Short para aproximar e garanta o que quiser."
        eyebrow="Provador virtual"
        title={
          <>
            Monte seu look <span className="font-serif font-normal text-brand italic">PCVP</span>
          </>
        }
      />
      <Reveal>
        <LookBuilder models={models} products={products} />
      </Reveal>
      <p className="mt-10 text-center text-xs text-neutral-500">{storeConfig.note}</p>
    </section>
  );
}

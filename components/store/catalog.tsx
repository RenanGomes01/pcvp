"use client";

import { priceLabel, Segmented, useTilt } from "@/components/store/controls";
import ProductSheet from "@/components/store/product-sheet";
import { CATEGORY_LABEL, GENDER_LABEL, type Category, type Product } from "@/config/store";
import { cn } from "@/lib/utils";
import { ArrowUpRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import { useState } from "react";

type GenderFilter = "todos" | "masculino" | "feminino";
type CategoryFilter = "todas" | Category;

/** Vitrine: filtros por gênero e peça + grade de cards. Clique abre o detalhe (Visão 3D). */
export default function Catalog({ products }: { products: Product[] }) {
  const [gender, setGender] = useState<GenderFilter>("todos");
  const [category, setCategory] = useState<CategoryFilter>("todas");
  const [open, setOpen] = useState<Product | null>(null);

  const list = products.filter(
    (p) => (gender === "todos" || p.gender === gender || p.gender === "unissex") && (category === "todas" || p.category === category),
  );

  return (
    <>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <Segmented
          id="loja-genero"
          label="Filtrar por gênero"
          onChange={setGender}
          options={[
            { value: "todos", label: "Todos" },
            { value: "masculino", label: "Masculino" },
            { value: "feminino", label: "Feminino" },
          ]}
          value={gender}
        />
        <Segmented
          id="loja-peca"
          label="Filtrar por peça"
          onChange={setCategory}
          options={[{ value: "todas" as const, label: "Todas" }, ...(Object.keys(CATEGORY_LABEL) as Category[]).map((c) => ({ value: c, label: CATEGORY_LABEL[c] }))]}
          size="sm"
          value={category}
        />
      </div>

      <motion.ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4" layout>
        <AnimatePresence mode="popLayout">
          {list.map((p, i) => (
            <motion.li
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94 }}
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              key={p.id}
              layout
              transition={{ duration: 0.4, delay: Math.min(i, 7) * 0.03, ease: [0.22, 1, 0.36, 1] }}
            >
              <ProductCard onOpen={() => setOpen(p)} product={p} />
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      {list.length === 0 && <p className="py-12 text-center text-sm text-neutral-400">Nenhuma peça com esses filtros.</p>}

      <ProductSheet onClose={() => setOpen(null)} product={open} />
    </>
  );
}

/** Card com inclinação 3D, troca para as costas no hover e cobrinha laranja na borda. */
function ProductCard({ product, onOpen }: { product: Product; onOpen: () => void }) {
  const tilt = useTilt(6);
  const front = product.angles.find((a) => a.key === "frente") ?? product.angles[0];
  const back = product.angles.find((a) => a.key === "costas");

  return (
    <motion.button
      aria-haspopup="dialog"
      aria-label={`${product.name}: ver detalhes, cores e tamanhos`}
      className="group relative block w-full rounded-[1.75rem] p-px text-left focus-visible:outline-none"
      onClick={onOpen}
      onPointerLeave={tilt.onPointerLeave}
      onPointerMove={tilt.onPointerMove}
      style={tilt.style}
      type="button"
    >
      <span aria-hidden className="absolute inset-0 rounded-[1.75rem] bg-white/10 transition-opacity duration-500 group-hover:opacity-0 group-focus-visible:opacity-0" />
      <span
        aria-hidden
        className="border-beam absolute inset-0 rounded-[1.75rem] opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100"
      />
      <span className="relative flex h-full flex-col overflow-hidden rounded-[calc(1.75rem-1px)] bg-neutral-900">
        <span className="relative block aspect-[4/5] bg-gradient-to-b from-white/[0.05] to-transparent">
          <span aria-hidden className="absolute inset-x-[20%] top-[12%] h-1/2 rounded-full bg-brand/0 blur-3xl transition-colors duration-700 group-hover:bg-brand/20" />
          <Image
            alt={product.name}
            className={cn("object-contain p-[7%] transition-[opacity,scale] duration-500 group-hover:scale-[1.04]", back && "group-hover:opacity-0")}
            fill
            sizes="(min-width: 1024px) 22vw, 45vw"
            src={front.src}
          />
          {back && (
            <Image
              alt=""
              className="object-contain p-[7%] opacity-0 transition-[opacity,scale] duration-500 group-hover:scale-[1.04] group-hover:opacity-100"
              fill
              sizes="(min-width: 1024px) 22vw, 45vw"
              src={back.src}
            />
          )}
          <span className="absolute top-3 left-3 rounded-full bg-neutral-950/70 px-2 py-0.5 text-[10px] font-semibold text-neutral-200 ring-1 ring-white/10 backdrop-blur">
            {GENDER_LABEL[product.gender]}
          </span>
          {product.variants[0].photo && (
            <span className="theme-fixed absolute right-3 bottom-3 rounded-full bg-brand px-2 py-0.5 text-[10px] font-semibold text-on-brand shadow-md shadow-brand/30">Foto real</span>
          )}
          {!product.inStock && (
            <span className="absolute top-3 right-3 rounded-full bg-red-500/15 px-2 py-0.5 text-[10px] font-semibold text-red-400">Esgotado</span>
          )}
        </span>
        <span className="flex flex-1 flex-col gap-2 p-3.5 sm:p-5">
          <span className="text-[10px] font-semibold tracking-[0.2em] text-brand uppercase sm:text-[11px]">{CATEGORY_LABEL[product.category]}</span>
          <span className="text-sm leading-snug font-semibold text-white sm:text-base">{product.name}</span>
          <span className="mt-auto flex items-center justify-between gap-2 pt-1">
            <span className="flex -space-x-1">
              {product.variants.map((v) => (
                <span
                  aria-hidden
                  className="size-4 rounded-full shadow-[0_0_0_1px_rgba(255,255,255,0.25)] ring-2 ring-neutral-900"
                  key={v.id}
                  style={{ background: `linear-gradient(135deg, ${v.swatch} 0 62%, ${v.swatchAccent ?? v.swatch} 62% 100%)` }}
                  title={v.name}
                />
              ))}
            </span>
            <span className="flex items-center gap-1 text-xs font-medium text-neutral-400 transition-colors group-hover:text-brand">
              {priceLabel(product.price)} <ArrowUpRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </span>
        </span>
      </span>
    </motion.button>
  );
}

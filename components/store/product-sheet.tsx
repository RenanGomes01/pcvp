"use client";

import AngleViewer from "@/components/store/angle-viewer";
import { priceLabel, SizePicker, Swatches } from "@/components/store/controls";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { CATEGORY_LABEL, checkoutUrl, GENDER_LABEL, type Product, type Size } from "@/config/store";
import { useSheetScrollLock } from "@/lib/use-sheet-scroll-lock";
import { cn } from "@/lib/utils";
import { ArrowUpRight, ShoppingBag } from "lucide-react";
import { useState } from "react";

/**
 * Detalhe do produto: Visão 3D + cor + tamanho + Comprar. No celular sobe de
 * baixo (rolagem só dentro do painel, sem vazar no Safari iOS); no desktop
 * vira um card central em duas colunas. Cobrinha laranja em volta do painel.
 *
 * A escolha (cor + tamanho) já forma um `OrderLine`; hoje o botão abre o link
 * externo, no futuro pode adicionar ao carrinho nativo.
 */
export default function ProductSheet({ product, color, onClose }: { product: Product | null; color?: string; onClose: () => void }) {
  const open = product !== null;
  const sheetProps = useSheetScrollLock();
  // mantém o conteúdo durante a animação de saída
  const [shown, setShown] = useState<Product | null>(product);
  if (product && product !== shown) setShown(product);
  const p = product ?? shown;

  return (
    <Sheet
      {...sheetProps}
      onOpenChange={(o) => !o && onClose()}
      onOpenChangeComplete={(o) => {
        sheetProps.onOpenChangeComplete(o);
        if (!o) setShown(null);
      }}
      open={open}
    >
      <SheetContent
        className={cn(
          "max-h-[92dvh] gap-0 overflow-hidden border-white/10 bg-neutral-950 p-0 text-neutral-200",
          "transition-[opacity,translate,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          "rounded-t-3xl pb-[env(safe-area-inset-bottom,0px)] max-sm:data-ending-style:translate-y-full max-sm:data-starting-style:translate-y-full",
          "sm:data-[side=bottom]:inset-x-auto sm:data-[side=bottom]:top-1/2 sm:data-[side=bottom]:bottom-auto sm:data-[side=bottom]:left-1/2 sm:max-h-[min(88dvh,760px)] sm:w-[calc(100%-3rem)] sm:max-w-4xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl sm:shadow-black/40 sm:data-ending-style:scale-95 sm:data-starting-style:scale-95",
        )}
        side="bottom"
      >
        {p && (
          <>
            <span aria-hidden className="border-beam-ring absolute inset-0 z-10" />
            <span aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 touch-none rounded-full bg-white/15 sm:hidden" />
            {/* key: cada produto começa com a própria seleção */}
            <ProductBody initialColor={color} key={`${p.id}-${color ?? ""}`} product={p} />
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

function ProductBody({ product, initialColor }: { product: Product; initialColor?: string }) {
  const [variantId, setVariantId] = useState(product.variants.find((v) => v.id === initialColor)?.id ?? product.variants[0].id);
  // peça de tamanho único (ex.: pulseira) já vem com o tamanho escolhido
  const [size, setSize] = useState<Size | null>(product.sizes.length === 1 ? product.sizes[0] : null);
  const [nudge, setNudge] = useState(0);
  const variant = product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const href = size ? checkoutUrl([{ product, variant, size, quantity: 1 }]) : null;

  return (
    <div className="grid min-h-0 overflow-y-auto overscroll-contain sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div className="p-4 pb-0 sm:p-6 sm:pr-3">
        {/* key: ao trocar a cor, o giro recomeça pela frente */}
        {/* celular: limita a altura para cor, tamanho e Comprar aparecerem logo abaixo */}
        <AngleViewer alt={`${product.name}, ${variant.name}`} angles={variant.angles} detail={variant.detail} illustrative={!variant.photo} className="mx-auto max-sm:max-w-[min(100%,36dvh)]" key={variant.id} />
      </div>
      <div className="flex flex-col p-5 sm:p-6 sm:pl-5">
        <SheetHeader className="gap-1 p-0 pr-10">
          <span className="text-[11px] font-semibold tracking-[0.2em] text-brand uppercase">
            {CATEGORY_LABEL[product.category]} · {GENDER_LABEL[product.gender]}
          </span>
          <SheetTitle className="text-2xl font-semibold text-white">{product.name}</SheetTitle>
          <SheetDescription className="text-sm text-neutral-400">{product.description}</SheetDescription>
        </SheetHeader>
        <p className="mt-4 text-2xl font-semibold text-white">{priceLabel(product.price)}</p>

        <div className="mt-6 space-y-5">
          <div>
            <p className="mb-2 text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">
              Cor <span className="ml-1 tracking-normal text-neutral-300 normal-case">{variant.name}</span>
            </p>
            <Swatches label="Cor" onChange={setVariantId} value={variant.id} variants={product.variants} />
          </div>
          <div>
            <p className="mb-2 text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase">Tamanho</p>
            <SizePicker
              disabled={!variant.inStock}
              invalid={nudge > 0 && !size}
              key={nudge}
              label="Tamanho"
              onChange={setSize}
              sizes={product.sizes}
              value={size}
            />
          </div>
        </div>

        <div className="mt-auto pt-7">
          {!variant.inStock ? (
            <p className="rounded-xl bg-white/[0.04] px-4 py-3 text-center text-sm text-neutral-400 ring-1 ring-white/10">Esta cor está esgotada no momento.</p>
          ) : href ? (
            <a
              className="theme-fixed group flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-on-brand shadow-lg shadow-brand/25 transition-[filter] hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
              href={href}
              rel="noopener noreferrer"
              target="_blank"
            >
              <ShoppingBag aria-hidden className="size-4" /> Comprar · {size}
              <ArrowUpRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </a>
          ) : (
            <button
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white/[0.06] text-sm font-semibold text-white ring-1 ring-white/15 transition-colors hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-brand focus-visible:outline-none"
              onClick={() => setNudge((n) => n + 1)}
              type="button"
            >
              <ShoppingBag aria-hidden className="size-4" /> Escolha um tamanho
            </button>
          )}
          <p className="mt-2.5 text-center text-[11px] text-neutral-500">
            {product.externalBuyUrl.includes("wa.me") ? "O pedido abre no WhatsApp com peça, cor e tamanho preenchidos." : "O pedido abre em nova aba."}
          </p>
        </div>
      </div>
    </div>
  );
}

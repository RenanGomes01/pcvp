import Navbar, { ScreenFrame } from "@/components/site/navbar";
import { Footer } from "@/components/site/sections";
import { StoreCatalog, StoreHero, StoreLookBuilder } from "@/components/store/store-sections";
import { storeConfig } from "@/config/store";
import { getStoreCatalog, getStoreModels } from "@/lib/store";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Loja",
  description: storeConfig.description,
  alternates: { canonical: "/loja" },
  openGraph: { url: "/loja", title: "Loja · PCVP Vôlei de Praia", description: storeConfig.description },
};

export default async function StorePage() {
  const [products, models] = await Promise.all([getStoreCatalog(), getStoreModels()]);
  return (
    <>
      <a
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-neutral-950"
        href="#conteudo"
      >
        Pular para o conteúdo
      </a>
      <ScreenFrame />
      <Navbar />
      <main className="flex-1" id="conteudo">
        <StoreHero />
        <StoreCatalog products={products} />
        <StoreLookBuilder models={models} products={products} />
      </main>
      <Footer />
    </>
  );
}

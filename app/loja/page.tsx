import Navbar, { ScreenFrame } from "@/components/site/navbar";
import { Footer } from "@/components/site/sections";
import StoreFront from "@/components/store/store-sections";
import { storeConfig } from "@/config/store";
import { getStoreCampaigns, getStoreCatalog, getUniformSwap } from "@/lib/store";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Loja oficial: uniformes de vôlei de praia",
  description: storeConfig.description,
  alternates: { canonical: "/loja" },
  openGraph: { url: "/loja", title: "Loja oficial PCVP: uniformes de vôlei de praia", description: storeConfig.description },
};

export default async function StorePage() {
  const [products, campaigns, swap] = await Promise.all([getStoreCatalog(), getStoreCampaigns(), getUniformSwap()]);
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
        <StoreFront campaigns={campaigns} products={products} swap={swap} />
      </main>
      <Footer />
    </>
  );
}

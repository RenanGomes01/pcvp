import { existsSync } from "node:fs";
import { join } from "node:path";
import { campaigns, products, type Campaign, type Product } from "@/config/store";

/**
 * Acesso ao catálogo da loja. Hoje lê `config/store.ts`; para migrar para o
 * Supabase/admin, troque só estas funções (as telas recebem os dados prontos).
 */
export async function getStoreCatalog(): Promise<Product[]> {
  return products;
}

const CAMPAIGN_EXTS = ["jpg", "jpeg", "png", "webp"];

/**
 * Banners de campanha. A foto do atleta é detectada no build em
 * `public/uniformes/campanhas/<id>.<ext>`: basta salvar o arquivo e publicar.
 * Sem foto, o banner usa os recortes dos atletas (`cutouts`), se houver, ou as
 * fotos das peças (`fallback`).
 */
export async function getStoreCampaigns(): Promise<Campaign[]> {
  const dir = join(process.cwd(), "public", "uniformes", "campanhas");
  return campaigns.map(({ fallback, cutouts = [], ...c }) => {
    const ext = CAMPAIGN_EXTS.find((e) => existsSync(join(dir, `${c.id}.${e}`)));
    return {
      ...c,
      image: ext ? `/uniformes/campanhas/${c.id}.${ext}` : null,
      // recortes transparentes dos atletas: só entram os arquivos que existem
      cutouts: cutouts.flatMap(({ file, ...a }) => (existsSync(join(dir, file)) ? [{ ...a, src: `/uniformes/campanhas/${file}` }] : [])),
      fallback: fallback.flatMap(([slug, color, angle = "frente"]) => {
        const v = products.find((p) => p.slug === slug)?.variants.find((x) => x.id === color);
        const a = v?.angles.find((x) => x.key === angle) ?? v?.angles[0];
        return a ? [a.src] : [];
      }),
    };
  });
}

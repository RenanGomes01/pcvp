import { closeSync, existsSync, openSync, readSync } from "node:fs";
import { join } from "node:path";
import { campaigns, products, uniformSwap, type Campaign, type Product, type ResolvedSwapLook } from "@/config/store";

/**
 * Acesso ao catálogo da loja. Hoje lê `config/store.ts`; para migrar para o
 * Supabase/admin, troque só estas funções (as telas recebem os dados prontos).
 */
export async function getStoreCatalog(): Promise<Product[]> {
  return products;
}

/** Largura ÷ altura de um PNG, lida do cabeçalho (IHDR) sem carregar a imagem. */
function pngRatio(path: string): number | undefined {
  const head = Buffer.alloc(24);
  const fd = openSync(path, "r");
  try {
    readSync(fd, head, 0, 24, 0);
  } finally {
    closeSync(fd);
  }
  if (head.toString("ascii", 12, 16) !== "IHDR") return undefined;
  return head.readUInt32BE(16) / head.readUInt32BE(20);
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
      cutouts: cutouts.flatMap(({ file, ...a }) => {
        const path = join(dir, file);
        return existsSync(path) ? [{ ...a, src: `/uniformes/campanhas/${file}`, ratio: pngRatio(path) }] : [];
      }),
      fallback: fallback.flatMap(([slug, color, angle = "frente"]) => {
        const v = products.find((p) => p.slug === slug)?.variants.find((x) => x.id === color);
        const a = v?.angles.find((x) => x.key === angle) ?? v?.angles[0];
        return a ? [a.src] : [];
      }),
    };
  });
}

/**
 * Looks da vitrine de troca de uniforme. Só entram os PNGs que existem em
 * `public/uniformes/troca-uniforme/`; a proporção de cada um é lida do arquivo
 * para o palco ter o formato exato da foto (sem esticar) e o `sizes` pedir a
 * largura certa ao otimizador de imagens.
 */
export async function getUniformSwap(): Promise<ResolvedSwapLook[]> {
  const dir = join(process.cwd(), "public", "uniformes", "troca-uniforme");
  return uniformSwap.looks.flatMap(({ file, ...look }) => {
    const path = join(dir, file);
    const ratio = existsSync(path) ? pngRatio(path) : undefined;
    return ratio ? [{ ...look, src: `/uniformes/troca-uniforme/${file}`, ratio }] : [];
  });
}

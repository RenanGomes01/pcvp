import { modelPhotos, products, type ModelPhoto, type Product } from "@/config/store";

/**
 * Acesso ao catálogo da loja. Hoje lê `config/store.ts`; para migrar para o
 * Supabase/admin, troque só esta função (as telas recebem `Product[]` pronto).
 */
export async function getStoreCatalog(): Promise<Product[]> {
  return products;
}

/** Fotos de modelos reais por combinação (provador). Mesmo caminho de migração. */
export async function getStoreModels(): Promise<ModelPhoto[]> {
  return modelPhotos;
}

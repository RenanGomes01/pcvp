import { products, type Product } from "@/config/store";

/**
 * Acesso ao catálogo da loja. Hoje lê `config/store.ts`; para migrar para o
 * Supabase/admin, troque só esta função (as telas recebem `Product[]` pronto).
 */
export async function getStoreCatalog(): Promise<Product[]> {
  return products;
}

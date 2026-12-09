"use client";

import { usePathname } from "next/navigation";

/**
 * Links de seção ("#planos") apontam para a home quando a página atual não é
 * a home (ex.: /loja → "/#planos"). Links externos e de rota ficam iguais.
 */
export function useSiteHref() {
  const pathname = usePathname();
  return (href: string) => (href.startsWith("#") && pathname !== "/" ? `/${href}` : href);
}

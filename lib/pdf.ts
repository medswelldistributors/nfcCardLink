// Catalogue PDF. Implemented in Phase 7.
import type { Product } from "./catalogue/types";

export async function downloadCataloguePdf(products: Product[] | null): Promise<void> {
  alert(`PDF: ${products?.length ?? 0} products (coming in Phase 7)`);
}

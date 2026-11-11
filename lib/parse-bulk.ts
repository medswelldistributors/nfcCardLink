// Exact port of legacy/helper.js parseBulkProducts (the golden test runs both on the same fixtures).

export type ParsedProduct = {
  id: string;
  name: string;
  companyName: string;
  content: string;
  form: string;
  mg: string;
  mrp: number | null;
  rate: number | null;
  unitOfSale: string;
  unitName: string;
  imageUrl: string | null;
};

/* Input:  "Product1\nCompanyName\nContent\nForm...\n\nProduct2..."  (separated by empty lines)
   Output: [{ name, companyName, content, form, mg, mrp, rate, unitOfSale, unitName, imageUrl }, ...] */
export function parseBulkProducts(rawText: unknown): ParsedProduct[] {
  if (!rawText || typeof rawText !== "string") return [];

  const productBlocks = rawText.trim().split(/\n\s*\n/); // product separator

  return productBlocks
    .map((block, index) => {
      const lines = block.split("\n").map((line) => line.trim());

      // Remove trailing empty lines only
      while (lines.length && lines[lines.length - 1] === "") {
        lines.pop();
      }

      // Required fields count = 9 (including companyName)
      if (lines.length < 9) {
        console.warn(`❌ Product ${index + 1} skipped: missing required fields (need 9 lines)`);
        return null;
      }

      const [
        name,
        companyName,
        content,
        form,
        mg,
        mrp,
        rate,
        unitOfSale, // eslint-disable-line @typescript-eslint/no-unused-vars -- always "PCS|BOX" (see below)
        unitName,
        imageUrl, // optional
      ] = lines;

      return {
        id: name.toLowerCase().replace(/\s+/g, ""),
        name,
        companyName,
        content,
        form,
        mg,
        mrp: mrp && mrp.trim() !== "-" ? Number(mrp) : null,
        rate: rate && rate.trim() !== "-" ? Number(rate) : null,
        unitOfSale: "PCS|BOX",
        unitName,
        imageUrl: imageUrl || null, // safe default
      };
    })
    .filter((p): p is ParsedProduct => p !== null);
}

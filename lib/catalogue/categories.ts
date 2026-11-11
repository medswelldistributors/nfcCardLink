import type { CategoryKey } from "./types";

// Single source of truth (D7), copied verbatim from legacy/product.js. Used by the UI and the PDF.
export const CATEGORY_MAP: Record<Exclude<CategoryKey, "other">, string[]> = {
  tablet: ["tablet", "tablets", "tab"],
  capsule: ["capsule", "capsules", "caps"],
  liquid: ["syrup", "dry syrup", "suspension", "suspensions", "drops", "solution", "bottol", "nasal spray", "bottols", "syrups", "solutions", "drop", "spray"],
  "cream-gel": ["cream", "gel", "tube", "soap", "tubes", "tub"],
  injection: ["injection", "infusion", "ampoules", "vaccine", "respules", "injections", "infusions", "vaccines"],
  "powder-sachet": ["powder", "sachet", "pack", "powders", "schets", "packs"],
};

export const CATEGORY_ORDER: CategoryKey[] = ["tablet", "capsule", "liquid", "cream-gel", "injection", "powder-sachet", "other"];

/** Pill labels, in pill order (catlogue.html). */
export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  tablet: "Tablet",
  capsule: "Capsule",
  liquid: "Liquid",
  "cream-gel": "Cream & Gel",
  injection: "Injection",
  "powder-sachet": "Powder & Sachet",
  other: "Other",
};

export const isCategoryKey = (s: string): s is CategoryKey => (CATEGORY_ORDER as string[]).includes(s);

/** The 3.3 rule: lowercase, no trim; "other" when the form is in no list. */
export function categoryOf(form: string | null | undefined): CategoryKey {
  const f = (form || "").toLowerCase();
  for (const cat of CATEGORY_ORDER) {
    if (cat === "other") continue;
    if (CATEGORY_MAP[cat].includes(f)) return cat;
  }
  return "other";
}

export const categoryIndex = (cat: CategoryKey) => CATEGORY_ORDER.indexOf(cat);

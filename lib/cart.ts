// The order (D13): pure functions. The React context lives in components/cart/CartProvider.tsx.
import { BUSINESS, CART_STORAGE_KEY } from "./site";

export type CartItem = { id: string; name: string; unit: string; quantity: number };
export type CartFile = { v: 1; items: CartItem[] };

/** "PCS|BOX" → ["PCS", "BOX"] (legacy/product.js). */
export const unitOptions = (unitOfSale: string) => unitOfSale.split("|").map((s) => s.trim());

/** The quantity rule of the old card: max(1, parseInt(value || 1)). */
export const parseQuantity = (value: string) => Math.max(1, parseInt(value || "1")) || 1;

/** Keeps the order in which items were ticked; ticking again never moves an item. */
export function addItem(items: CartItem[], item: CartItem): CartItem[] {
  return items.some((i) => i.id === item.id) ? items : [...items, item];
}
export const removeItem = (items: CartItem[], id: string) => items.filter((i) => i.id !== id);
export const updateItem = (items: CartItem[], id: string, patch: Partial<Omit<CartItem, "id">>) => items.map((i) => (i.id === id ? { ...i, ...patch } : i));

/** Exactly the old loop's output (legacy/product.js, submit-order-btn). */
export function buildOrderMessage(items: Pick<CartItem, "name" | "quantity" | "unit">[]): string {
  let message = "Hello MedsWell! I would like to place an order for:\n\n";
  items.forEach((details) => {
    message += `- ${details.name}: ${details.quantity} ${details.unit}(s)\n`;
  });
  return message;
}

export const whatsappUrl = (msg: string) => `https://wa.me/${BUSINESS.whatsappNumber}?text=` + encodeURIComponent(msg);

// ---- storage (every access wrapped: private mode, blocked storage, bad JSON) ----

export function readCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const file = JSON.parse(raw) as CartFile;
    if (file?.v !== 1 || !Array.isArray(file.items)) return [];
    return file.items.filter((i) => i && typeof i.id === "string" && typeof i.name === "string").map((i) => ({ id: i.id, name: i.name, unit: String(i.unit ?? ""), quantity: Number(i.quantity) || 1 }));
  } catch {
    return [];
  }
}

export function writeCart(items: CartItem[]) {
  try {
    if (items.length) localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ v: 1, items } satisfies CartFile));
    else localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    /* storage unavailable: the cart still works for this page view */
  }
}

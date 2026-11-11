"use client";
// The checkbox → quantity + unit control of the old card, bound to the shared cart (D13).
import { useEffect, useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { parseQuantity, unitOptions } from "@/lib/cart";
import type { Product } from "@/lib/catalogue/types";

export function useOrderControl(p: Pick<Product, "id" | "name" | "unitOfSale">) {
  const { items, add, remove, update } = useCart();
  const item = items.find((i) => i.id === p.id);
  const units = unitOptions(p.unitOfSale);
  const [unit, setUnit] = useState(units[0] ?? "");
  const [qty, setQty] = useState("1");

  // Follow the cart when it changes elsewhere (storage, another tab, another control for the same product).
  useEffect(() => {
    if (!item) return;
    setUnit(item.unit);
    setQty((q) => (parseQuantity(q) === item.quantity ? q : String(item.quantity)));
  }, [item?.unit, item?.quantity]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    checked: !!item,
    units,
    unit: item?.unit ?? unit,
    qty,
    toggle(checked: boolean) {
      if (checked) {
        setQty("1");
        add({ id: p.id, name: p.name, unit: item?.unit ?? unit, quantity: 1 });
      } else remove(p.id);
    },
    setUnit(u: string) {
      setUnit(u);
      if (item) update(p.id, { unit: u });
    },
    setQty(v: string) {
      setQty(v);
      if (item) update(p.id, { quantity: parseQuantity(v) });
    },
  };
}

/** The quantity selector (unit select + number input) exactly as the old card drew it. */
export function QuantitySelector({ name, ctl, disabled }: { name: string; ctl: ReturnType<typeof useOrderControl>; disabled?: boolean }) {
  return (
    <div
      className="quantity-selector input-group input-group-sm shadow-sm rounded"
      style={{ display: ctl.checked ? "flex" : "none", maxWidth: 140, border: "1px solid var(--brand-border)", overflow: "hidden" }}
    >
      <select
        className="form-select quantity-unit-select bg-light border-0 fw-medium"
        style={{ fontSize: "0.75rem", cursor: "pointer", paddingRight: "1.5rem", borderRadius: 0 }}
        aria-label={`Unit for ${name}`}
        value={ctl.unit}
        disabled={disabled}
        onChange={(e) => ctl.setUnit(e.target.value)}
      >
        {ctl.units.map((u, i) => (
          <option key={`${u}-${i}`} value={u}>
            {u}
          </option>
        ))}
      </select>
      <input
        type="number"
        className="form-control text-center quantity-input border-0 border-start"
        min={1}
        style={{ fontWeight: 600, maxWidth: 50, borderRadius: 0 }}
        aria-label={`Quantity of ${name}`}
        value={ctl.qty}
        disabled={disabled}
        onChange={(e) => ctl.setQty(e.target.value)}
      />
    </div>
  );
}

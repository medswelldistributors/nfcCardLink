"use client";
// Floating "Place Order" button + the order summary dialog (catlogue.html #orderModal), plus "Clear order" (D13).
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { buildOrderMessage, whatsappUrl } from "@/lib/cart";
import { useCart } from "./CartProvider";

export function OrderBar() {
  const { items, clear } = useCart();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" className={`btn btn-success floating-order-btn align-items-center gap-2${items.length > 0 ? " visible" : ""}`} onClick={() => setOpen(true)}>
        <Icon name="cart-shopping" />
        <span>Place Order</span>
        <span className="item-count-badge">{items.length}</span>
      </button>

      <Dialog open={open} onClose={() => setOpen(false)} labelledBy="orderModalLabel" dialogClassName="modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-header">
          <h5 className="modal-title" id="orderModalLabel">
            Your Order Summary
          </h5>
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setOpen(false)}></button>
        </div>
        <div className="modal-body p-4" id="order-modal-body">
          {items.length === 0 ? (
            <p className="text-center text-muted">No products selected.</p>
          ) : (
            <>
              <h6>Selected Products:</h6>
              <ul className="list-group list-group-flush">
                {items.map((i) => (
                  <li key={i.id} className="list-group-item d-flex justify-content-between">
                    <span>{i.name} </span>
                    <strong>
                      {i.quantity} {i.unit}(s)
                    </strong>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <div className="modal-footer flex-column align-items-stretch p-3">
          <button
            type="button"
            className="btn btn-success btn-lg w-100"
            id="submit-order-btn"
            disabled={items.length === 0}
            onClick={() => {
              if (items.length === 0) return;
              window.open(whatsappUrl(buildOrderMessage(items)), "_blank");
            }}
          >
            <Icon name="whatsapp" className="me-2" />
            Submit via WhatsApp
          </button>
          <div className="d-flex gap-2 mt-2">
            <button type="button" className="btn btn-outline-danger flex-fill" id="clear-order-btn" disabled={items.length === 0} onClick={clear}>
              Clear order
            </button>
            <button type="button" className="btn btn-secondary flex-fill" onClick={() => setOpen(false)}>
              Close
            </button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

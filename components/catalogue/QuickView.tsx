"use client";
// The image click dialog (catlogue.html #productModal, legacy/product.js initModals).
import { Dialog } from "@/components/ui/Dialog";
import { ProductImage } from "@/components/ui/ProductImage";
import type { Product } from "@/lib/catalogue/types";
import { useDistributorRates } from "./DistributorRateProvider";
import { LockedRate } from "./LockedRate";

export function QuickView({ product: p, onClose }: { product: Product | null; onClose: () => void }) {
  const { unlocked } = useDistributorRates();
  return (
    <Dialog open={!!p} onClose={onClose} labelledBy="productModalLabel" dialogClassName="modal-dialog-centered modal-lg">
      {p ? (
        <>
          <div className="modal-header">
            <h5 className="modal-title" id="productModalLabel">
              Product Details
            </h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={onClose}></button>
          </div>
          <div className="modal-body p-4">
            <div className="text-center mb-4">
              <ProductImage
                src={p.imageUrl}
                alt="Product Image"
                className="img-fluid rounded"
                sizes="(max-width: 575px) 100vw, 480px"
                style={{ maxHeight: 300, objectFit: "contain", width: "auto" }}
              />
            </div>
            <div>
              <h2 className="fw-bold mb-3 text-center" id="modal-product-name">
                {p.name}
              </h2>
              <div id="modal-product-details">
                <ul className="list-group list-group-flush">
                  {p.content ? (
                    <li className="list-group-item d-flex justify-content-between">
                      <strong>Content:</strong> <span>{p.content}</span>
                    </li>
                  ) : null}
                  {p.form ? (
                    <li className="list-group-item d-flex justify-content-between">
                      <strong>Form:</strong> <span>{p.form}</span>
                    </li>
                  ) : null}
                  {p.companyName ? (
                    <li className="list-group-item d-flex justify-content-between">
                      <strong>Company:</strong> <span>{p.companyName}</span>
                    </li>
                  ) : null}
                  {p.mg ? (
                    <li className="list-group-item d-flex justify-content-between">
                      <strong>Strength/Vol:</strong> <span>{p.mg}</span>
                    </li>
                  ) : null}
                </ul>
                <hr className="my-3" />
                {p.mrp ? (
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-muted fs-5">MRP:</span>
                    <span className="fs-5 text-decoration-line-through">&#8377; {p.mrp}</span>
                  </div>
                ) : null}
                {p.rate ? (
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="text-muted fs-5">Your Rate:</span>
                    {unlocked ? <span className="h3 fw-bold text-primary mb-0">&#8377; {p.rate}</span> : <LockedRate />}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </Dialog>
  );
}

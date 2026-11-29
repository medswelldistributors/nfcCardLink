import { Icon } from "@/components/ui/Icon";

/** The ±5% note (catlogue.html "Rate Disclaimer Banner"). */
export function PriceNote() {
  return (
    <div className="container my-3">
      <div className="alert alert-warning d-inline-flex align-items-center gap-2 border-0 rounded-pill px-4 py-2 mx-auto shadow-sm price-note">
        <Icon name="circle-info" className="text-warning" />
        <span>
          Note: Prices may vary by up to <strong className="text-danger">±5%</strong> depending on the order quantity.
        </span>
      </div>
    </div>
  );
}

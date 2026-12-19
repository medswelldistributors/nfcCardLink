"use client";
import { Icon } from "@/components/ui/Icon";
import { useDistributorRates } from "./DistributorRateProvider";

/** Compact catalogue header control. Hidden after rates are unlocked. */
export function UnlockDistributorRates() {
  const { unlocked, requestUnlock } = useDistributorRates();
  if (unlocked) return null;
  return (
    <button type="button" className="btn btn-unlock-pill" onClick={requestUnlock}>
      <Icon name="lock" className="me-2" />
      Unlock Distributor Rates
    </button>
  );
}

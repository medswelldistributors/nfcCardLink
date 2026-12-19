"use client";
import { Icon } from "@/components/ui/Icon";
import { useDistributorRates } from "./DistributorRateProvider";

/** Clickable lock shown in place of a distributor rate until the catalogue is unlocked. */
export function LockedRate({ className = "" }: { className?: string }) {
  const { requestUnlock } = useDistributorRates();
  return (
    <button type="button" className={`locked-rate ${className}`.trim()} onClick={requestUnlock}>
      <Icon name="lock" />
      <span>View Distributor Rate</span>
    </button>
  );
}

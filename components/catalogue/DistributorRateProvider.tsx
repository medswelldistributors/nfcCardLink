"use client";
// Catalogue-wide distributor rate lock. Starts locked so the static HTML never paints a rate, then restores
// a previous unlock from localStorage after mount. The password modal is shared by the header button and every locked rate.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { passwordMatches, readDistributorUnlocked, writeDistributorUnlocked } from "@/lib/catalogue/distributor-access";

type DistributorRateState = {
  unlocked: boolean;
  requestUnlock: () => void;
};

const DistributorRateContext = createContext<DistributorRateState | null>(null);

export function useDistributorRates(): DistributorRateState {
  const ctx = useContext(DistributorRateContext);
  if (!ctx) throw new Error("useDistributorRates must be used inside DistributorRateProvider");
  return ctx;
}

export function DistributorRateProvider({ children }: { children: React.ReactNode }) {
  const [unlocked, setUnlocked] = useState(false);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (readDistributorUnlocked()) setUnlocked(true);
  }, []);

  const requestUnlock = useCallback(() => {
    setPassword("");
    setError("");
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setPassword("");
    setError("");
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordMatches(password)) {
      setError("Incorrect password. Please try again.");
      return;
    }
    writeDistributorUnlocked();
    setUnlocked(true);
    close();
  };

  const value = useMemo(() => ({ unlocked, requestUnlock }), [unlocked, requestUnlock]);

  return (
    <DistributorRateContext.Provider value={value}>
      {children}
      <Dialog open={open} onClose={close} labelledBy="distributorRateModalLabel" dialogClassName="modal-dialog-centered">
        <form onSubmit={submit}>
          <div className="modal-header">
            <h5 className="modal-title" id="distributorRateModalLabel">
              Unlock Distributor Rates
            </h5>
            <button type="button" className="btn-close" aria-label="Close" onClick={close}></button>
          </div>
          <div className="modal-body">
            <label className="form-label" htmlFor="distributor-rate-password">
              Password
            </label>
            <input
              id="distributor-rate-password"
              className={`form-control${error ? " is-invalid" : ""}`}
              type="password"
              autoComplete="off"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "distributor-rate-error" : undefined}
              autoFocus
            />
            {error ? (
              <div className="invalid-feedback d-block" id="distributor-rate-error" role="alert">
                {error}
              </div>
            ) : null}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={close}>
              Close
            </button>
            <button type="submit" className="btn btn-primary">
              Unlock
            </button>
          </div>
        </form>
      </Dialog>
    </DistributorRateContext.Provider>
  );
}

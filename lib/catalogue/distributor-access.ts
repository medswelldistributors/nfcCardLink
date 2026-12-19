/** Browser-only unlock for distributor rates. The password comes from the public env var; it is not a secret. */
export const DISTRIBUTOR_UNLOCK_KEY = "medswell-distributor-rates-v1";

/** Literal read so Next inlines the value into the static client bundle. */
export function distributorPassword(): string {
  return process.env.NEXT_PUBLIC_DISTRIBUTOR_PASSWORD ?? "";
}

export function passwordMatches(input: string): boolean {
  const expected = distributorPassword();
  return expected.length > 0 && input === expected;
}

export function readDistributorUnlocked(): boolean {
  try {
    return localStorage.getItem(DISTRIBUTOR_UNLOCK_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeDistributorUnlocked(): void {
  try {
    localStorage.setItem(DISTRIBUTOR_UNLOCK_KEY, "1");
  } catch {
    /* private mode: the unlock still lasts for this page view */
  }
}

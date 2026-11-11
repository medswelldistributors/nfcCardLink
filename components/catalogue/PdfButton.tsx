"use client";
// "Download Full Catalog (PDF)". jsPDF loads only on click; the list is the fresh store's full list (D7).
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { loadCatalogue } from "@/lib/catalogue/store";

export function PdfButton() {
  const [busy, setBusy] = useState(false);
  const onClick = async () => {
    setBusy(true);
    try {
      const { downloadCataloguePdf } = await import("@/lib/pdf");
      const file = await loadCatalogue().catch(() => null);
      await downloadCataloguePdf(file ? file.products : null);
    } finally {
      setBusy(false);
    }
  };
  return (
    <button id="generate-pdf-btn" className="btn btn-pdf-pill" disabled={busy} onClick={onClick}>
      {busy ? (
        <>
          <Icon name="spinner" spin className="me-2" />
          Generating PDF...
        </>
      ) : (
        <>
          <Icon name="file-pdf" className="me-2" /> Download Full Catalog (PDF)
        </>
      )}
    </button>
  );
}

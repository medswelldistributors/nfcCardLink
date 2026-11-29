"use client";
// legacy/addProduct.html + addProduct.js: bulk text → live preview → per-product validation → sequential writes →
// results dialog. After the run, meta/catalogue is bumped once if anything was added (Phase 7).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Icon } from "@/components/ui/Icon";
import { addProduct, bumpCatalogueVersion } from "@/lib/firebase/products";
import { parseBulkProducts } from "@/lib/parse-bulk";
import { isEmpty, validateProductForm } from "@/lib/validation";

type Result = { index: number; name: string; status: "success" | "failed"; reason?: string };
type AlertState = { message: string; type: "success" | "error" } | null;

const SAVED_HINT = "Saved. Visitors see it now. Google sees it after the next site build.";
const BUMP_WARNING = "Saved. The website may take until the next build to show it.";

function Preview({ text, touched }: { text: string; touched: boolean }) {
  if (text.trim() === "") {
    return <div className="text-center text-muted small py-3">{touched ? "Start typing to see product blocks..." : "Start typing to see structure..."}</div>;
  }
  let productCount = 0;
  let isNewBlock = true;
  return (
    <>
      {text.split("\n").map((line, index) => {
        if (line.trim() === "") {
          isNewBlock = true;
          return (
            <div key={index} className="preview-item preview-separator">
              <span>
                <Icon name="arrows-up-down" className="me-1" /> Separator
              </span>
            </div>
          );
        }
        if (isNewBlock) {
          productCount++;
          isNewBlock = false;
          return (
            <div key={index} className="preview-item preview-product-head">
              <span className="badge-number">#{productCount}</span>
              <span>{line.substring(0, 50)}...</span>
            </div>
          );
        }
        return (
          <div key={index} className="preview-item preview-product-detail">
            <Icon name="turn-up" rotation={90} className="me-2 text-muted" style={{ fontSize: "0.7rem" }} />
            <span>{line.substring(0, 50)}...</span>
          </div>
        );
      })}
    </>
  );
}

const countProducts = (text: string) => {
  let n = 0;
  let isNewBlock = true;
  for (const line of text.split("\n")) {
    if (line.trim() === "") isNewBlock = true;
    else if (isNewBlock) {
      n++;
      isNewBlock = false;
    }
  }
  return n;
};

export function AddProductForm() {
  const [text, setText] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [alertState, setAlertState] = useState<AlertState>(null);
  const [results, setResults] = useState<Result[] | null>(null);
  const [resultNote, setResultNote] = useState<{ text: string; warn: boolean } | null>(null);
  const [pasteOk, setPasteOk] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const preview = useRef<HTMLDivElement>(null);
  const alertTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showAlert = (message: string, type: "success" | "error") => {
    setAlertState({ message, type });
    if (alertTimer.current) clearTimeout(alertTimer.current);
    alertTimer.current = setTimeout(() => setAlertState(null), 3000); // Auto hide after 3 seconds
  };
  useEffect(() => () => void (alertTimer.current && clearTimeout(alertTimer.current)), []);

  // Scroll the visualizer to the bottom after each change
  useEffect(() => {
    if (preview.current) preview.current.scrollTop = preview.current.scrollHeight;
  }, [text]);

  const update = (value: string) => {
    setText(value);
    setTouched(true);
  };

  const paste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) {
        update(clip);
        input.current?.focus();
        setPasteOk(true);
        setTimeout(() => setPasteOk(false), 1000);
      } else {
        showAlert("Clipboard is empty!", "error");
      }
    } catch (err) {
      console.error("Failed to read clipboard contents: ", err);
      showAlert("Unable to access clipboard. Please paste manually.", "error");
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const textData = text.trim();
    if (isEmpty(textData)) {
      showAlert("Please enter valid product details text.", "error");
      return;
    }

    setBusy(true);
    try {
      const products = parseBulkProducts(textData);
      if (products.length === 0) {
        showAlert("No valid products found. Each product needs at least 9 lines.", "error");
        return;
      }

      const out: Result[] = [];
      for (let i = 0; i < products.length; i++) {
        const product = products[i];
        const productLabel = product.name || `Product ${i + 1}`;
        const validation = validateProductForm(product);
        if (!validation.isValid) {
          out.push({ index: i + 1, name: productLabel, status: "failed", reason: validation.errors.join(", ") });
          continue;
        }
        try {
          await addProduct(product);
          out.push({ index: i + 1, name: productLabel, status: "success" });
        } catch (apiError) {
          console.error(`Failed to add "${productLabel}":`, apiError);
          out.push({ index: i + 1, name: productLabel, status: "failed", reason: (apiError as Error).message || "Firestore write failed" });
        }
      }

      const successCount = out.filter((r) => r.status === "success").length;
      const failCount = out.filter((r) => r.status === "failed").length;

      let note: { text: string; warn: boolean } | null = null;
      if (successCount > 0) {
        try {
          await bumpCatalogueVersion();
          note = { text: SAVED_HINT, warn: false };
        } catch (err) {
          console.error("[AddProduct] meta/catalogue bump failed:", err);
          note = { text: BUMP_WARNING, warn: true };
        }
      }
      setResultNote(note);
      setResults(out);

      if (failCount === 0) {
        showAlert(`All ${successCount} products added successfully!`, "success");
        setText("");
      } else if (successCount === 0) {
        showAlert(`All ${failCount} products failed. See details above.`, "error");
      } else {
        showAlert(`${successCount} added, ${failCount} failed. See details above.`, "error");
      }
    } catch (error) {
      console.error(error);
      showAlert("Unexpected error. Check console for details.", "error");
    } finally {
      setBusy(false);
    }
  };

  const successCount = results?.filter((r) => r.status === "success").length ?? 0;
  const failCount = results?.filter((r) => r.status === "failed").length ?? 0;
  const headerStyle: React.CSSProperties =
    failCount === 0
      ? { background: "linear-gradient(135deg, #198754, #20c997)", color: "white" }
      : successCount === 0
        ? { background: "linear-gradient(135deg, #dc3545, #e74c3c)", color: "white" }
        : { background: "linear-gradient(135deg, #fd7e14, #ffc107)", color: "#333" };

  return (
    <main className="container admin-main">
      <div className="row justify-content-center">
        <div className="col-12 col-md-10 col-lg-8">
          <div
            id="alert-box"
            className={`alert alert-custom ${alertState ? (alertState.type === "success" ? "alert-success-custom mb-4" : "alert-error-custom mb-4") : "mb-3"}`}
            role="alert"
            style={{ display: alertState ? "flex" : "none" }}
          >
            <Icon name={alertState?.type === "success" ? "circle-check" : "triangle-exclamation"} className="me-2 fs-5" />
            <span id="alert-message">{alertState?.message}</span>
          </div>

          <div className="admin-card p-4 position-relative">
            <div className="loading-overlay" id="loader" style={{ display: busy ? "flex" : "none" }}>
              <div className="spinner-border text-primary" role="status"></div>
            </div>

            <form id="addProductForm" onSubmit={onSubmit}>
              <div className="mb-3">
                <label className="form-label text-primary fw-bold" htmlFor="productData">
                  {" "}
                  <Icon name="pen-to-square" className="me-2" />
                  Product Input{" "}
                </label>

                <div className="textarea-wrapper">
                  <textarea
                    ref={input}
                    className="form-control custom-textarea"
                    id="productData"
                    placeholder={"Line 1: Product Name | Price\nLine 2: (Leave Empty)\nLine 3: Product Name..."}
                    value={text}
                    onChange={(e) => update(e.target.value)}
                  ></textarea>

                  <button type="button" className="btn-paste-float" id="pasteBtn" title="Paste" aria-label="Paste" onClick={paste}>
                    <Icon name={pasteOk ? "check" : "paste"} />
                  </button>
                </div>
                <div className="form-text text-muted d-flex justify-content-between">
                  <span>
                    <Icon name="circle-info" className="me-1" /> Background lines help identify spacing.
                  </span>
                  <span id="line-counter">{!touched ? "0 Lines" : text.trim() === "" ? "0 Products" : `${countProducts(text)} Products Found`}</span>
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label small text-muted text-uppercase fw-bold">Live Visualizer</label>
                <div id="preview-area" className="preview-container" ref={preview}>
                  <Preview text={text} touched={touched} />
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn btn-light rounded-pill px-4"
                  id="clearBtn"
                  onClick={() => {
                    update("");
                    input.current?.focus();
                  }}
                >
                  Clear
                </button>
                <button type="submit" className="btn btn-primary rounded-pill px-4" style={{ background: "var(--brand-primary)", border: "none" }} disabled={busy}>
                  {busy ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Adding...
                    </>
                  ) : (
                    "Add Product"
                  )}
                </button>
              </div>
            </form>
          </div>

          <div className="text-center mt-3">
            <Link href="/catlogue" className="text-decoration-none text-muted small">
              Back to Catalog
            </Link>
          </div>
        </div>
      </div>

      <Dialog
        open={results !== null}
        onClose={() => setResults(null)}
        labelledBy="resultsModalLabel"
        dialogClassName="modal-dialog-centered modal-dialog-scrollable"
        contentStyle={{ borderRadius: 12, border: "none" }}
      >
        <div className="modal-header" id="resultsModalHeader" style={{ borderRadius: "12px 12px 0 0", ...headerStyle }}>
          <h5 className="modal-title" id="resultsModalLabel">
            <Icon name="clipboard-list" className="me-2" />
            Add Results
          </h5>
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setResults(null)}></button>
        </div>
        <div className="modal-body" id="resultsModalBody" style={{ maxHeight: 400 }}>
          <div className="mb-3 d-flex gap-2 flex-wrap">
            <span className="badge bg-success rounded-pill px-3 py-2" id="results-added">
              <Icon name="check" className="me-1" />
              {successCount} Added
            </span>
            <span className="badge bg-danger rounded-pill px-3 py-2" id="results-failed">
              <Icon name="xmark" className="me-1" />
              {failCount} Failed
            </span>
          </div>
          {results?.map((r) => {
            const ok = r.status === "success";
            return (
              <div
                key={r.index}
                className="d-flex align-items-start gap-2 p-2 mb-2 result-item"
                style={{ borderLeft: `3px solid ${ok ? "#198754" : "#dc3545"}`, background: ok ? "#f0fdf4" : "#fef2f2", borderRadius: 6 }}
              >
                <Icon name={ok ? "circle-check" : "circle-xmark"} className={`text-${ok ? "success" : "danger"} mt-1`} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong className="d-block text-truncate" style={{ fontSize: "0.9rem" }}>
                    #{r.index} {r.name}
                  </strong>
                  {!ok ? <small className="text-danger">{r.reason}</small> : null}
                </div>
              </div>
            );
          })}
          {resultNote ? (
            <p className={`small mb-0 mt-3 ${resultNote.warn ? "text-warning-emphasis" : "text-muted"}`} id="results-note">
              {resultNote.text}
            </p>
          ) : null}
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-secondary rounded-pill px-4" onClick={() => setResults(null)}>
            Close
          </button>
        </div>
      </Dialog>
    </main>
  );
}

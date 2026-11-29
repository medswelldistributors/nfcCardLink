"use client";
// legacy/updateProduct.html + updateProduct.js: search → select → edit → update / delete, with the same toasts.
// After each successful write meta/catalogue is bumped (Phase 7) and a hint explains when the change shows.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useToast } from "@/components/ui/Toast";
import { bumpCatalogueVersion, deleteProduct, fetchProducts, getProductById, updateProduct, type AdminProduct, type ProductUpdate } from "@/lib/firebase/products";
import { validateProductForm } from "@/lib/validation";

type Fields = {
  productId: string;
  name: string;
  companyName: string;
  content: string;
  form: string;
  mg: string;
  isPopular: boolean;
  mrp: string;
  rate: string;
  unitOfSale: string;
  unitName: string;
  imageUrl: string;
};

const EMPTY: Fields = { productId: "", name: "", companyName: "", content: "", form: "", mg: "", isPopular: false, mrp: "", rate: "", unitOfSale: "", unitName: "", imageUrl: "" };

const toFields = (product: AdminProduct): Fields => ({
  productId: product.id,
  name: product.name || "",
  companyName: product.companyName || "",
  content: product.content || "",
  form: product.form || "",
  mg: product.mg || "",
  isPopular: product.isPopular === true,
  mrp: product.mrp ? String(product.mrp) : "",
  rate: product.rate ? String(product.rate) : "",
  unitOfSale: product.unitOfSale || "",
  unitName: product.unitName || "",
  imageUrl: product.imageUrl || "",
});

const SAVED_HINT = "Saved. Visitors see it now. Google sees it after the next site build.";
const BUMP_WARNING = "Saved. The website may take until the next build to show it.";

function errorText(error: unknown, action: "load" | "update" | "delete") {
  const code = (error as { code?: string })?.code;
  if (code === "permission-denied") return action === "load" ? "Authentication required. Please log in to view products." : "Authentication required. Please log in and try again.";
  if (code === "unavailable") return action === "load" ? "Service temporarily unavailable. Please try refreshing the page." : "Service temporarily unavailable. Please try again later.";
  return action === "load"
    ? "Failed to load products. Please check your connection and try again."
    : action === "update"
      ? "Failed to update product. Please check your connection and try again."
      : "Failed to delete product. Please check your connection and try again.";
}

export function UpdateProductForm() {
  const toast = useToast();
  const [allProducts, setAllProducts] = useState<AdminProduct[]>([]);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [fields, setFields] = useState<Fields>(EMPTY);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const editSection = useRef<HTMLDivElement>(null);
  const { show: showToast } = toast;

  // --- LOAD PRODUCTS ON PAGE LOAD ---
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await fetchProducts();
        if (cancelled) return;
        setAllProducts(list);
        showToast(`Loaded ${list.length} products successfully!`, "success", 3000);
      } catch (error) {
        console.error("[UpdateProduct] Error loading products:", error);
        if (!cancelled) showToast(errorText(error, "load"), "error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const q = query.toLowerCase().trim();
  const filtered = q ? allProducts.filter((p) => (p.name ?? "").toLowerCase().includes(q) || (p.companyName && p.companyName.toLowerCase().includes(q))) : [];

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setFields((f) => ({ ...f, [k]: v }));

  const select = (product: AdminProduct) => {
    setSelectedId(product.id);
    setFields(toFields(product));
    setEditing(true);
    setHint(null);
    requestAnimationFrame(() => editSection.current?.scrollIntoView({ behavior: "smooth" }));
  };

  const cancelEdit = () => {
    setSelectedId(null);
    setFields(EMPTY);
    setEditing(false);
  };

  const bump = async (deletedId?: string) => {
    try {
      await bumpCatalogueVersion(deletedId ? { deletedId } : {});
      setHint(SAVED_HINT);
    } catch (err) {
      console.error("[UpdateProduct] meta/catalogue bump failed:", err);
      showToast(BUMP_WARNING, "warning");
      setHint(BUMP_WARNING);
    }
  };

  // --- UPDATE PRODUCT SUBMIT ---
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const docId = fields.productId;
    if (!docId) {
      showToast("Please select a product to update.", "warning");
      return;
    }

    setUpdating(true);
    showToast("Updating product...", "info", 2000);
    try {
      const existingProduct = await getProductById(docId);
      if (!existingProduct) {
        showToast("Product not found. It may have been deleted by another user.", "error");
        return;
      }

      const updatedData: ProductUpdate = {
        name: fields.name.trim(),
        companyName: fields.companyName.trim(),
        content: fields.content.trim(),
        form: fields.form.trim(),
        mg: fields.mg.trim(),
        isPopular: fields.isPopular,
        mrp: fields.mrp.trim() ? Number(fields.mrp) : null,
        rate: fields.rate.trim() ? Number(fields.rate) : null,
        unitOfSale: fields.unitOfSale.trim(),
        unitName: fields.unitName.trim(),
        imageUrl: fields.imageUrl.trim() || null,
      };

      const validation = validateProductForm(updatedData);
      if (!validation.isValid) {
        showToast(validation.firstError!, "error");
        return;
      }

      await updateProduct(docId, updatedData);
      setAllProducts((list) => list.map((p) => (p.id === docId ? { ...p, ...updatedData } : p)));
      showToast("Product updated successfully!", "success");
      await bump();
    } catch (error) {
      console.error("[UpdateProduct] Error updating product:", error);
      showToast(errorText(error, "update"), "error");
    } finally {
      setUpdating(false);
    }
  };

  // --- DELETE PRODUCT ---
  const onDelete = async () => {
    const docId = fields.productId;
    if (!docId) {
      showToast("Please select a product to delete.", "warning");
      return;
    }
    const confirmed = confirm(`Are you sure you want to delete "${fields.name}"?\n\nThis action cannot be undone.`);
    if (!confirmed) return;

    setDeleting(true);
    showToast("Deleting product...", "info", 2000);
    try {
      await deleteProduct(docId);
      setAllProducts((list) => list.filter((p) => p.id !== docId));
      showToast("Product deleted successfully!", "success");
      cancelEdit();
      await bump(docId);
    } catch (error) {
      console.error("[UpdateProduct] Error deleting product:", error);
      showToast(errorText(error, "delete"), "error");
    } finally {
      setDeleting(false);
    }
  };

  const busy = loading || updating || deleting;

  return (
    <main className="container admin-main pb-5">
      <div className="row justify-content-center">
        <div className="col-12 col-md-10 col-lg-8">
          {toast.view}

          <div className="admin-card p-4 position-relative">
            <div className="loading-overlay" id="loader" style={{ display: busy ? "flex" : "none" }}>
              <div className="spinner-border text-primary" role="status"></div>
            </div>

            {/* STEP 1: Search Products */}
            <div id="search-section">
              <label className="form-label text-primary fw-bold mb-3" htmlFor="search-input">
                {" "}
                <Icon name="magnifying-glass" className="me-2" />
                Search Product to Edit{" "}
              </label>

              <div className="search-wrapper mb-3">
                <div className="search-icon-box">
                  <Icon name="magnifying-glass" />
                </div>
                <input type="text" id="search-input" className="form-control" placeholder="Type product name..." value={query} onChange={(e) => setQuery(e.target.value)} />
              </div>

              <div id="products-list" className="products-scroll">
                {!q ? (
                  <div className="text-center text-muted small py-3">
                    <Icon name="arrow-up" className="me-2" />
                    Start typing to search products...
                  </div>
                ) : filtered.length === 0 ? (
                  <div className="text-center text-muted small py-3">No products found.</div>
                ) : (
                  filtered.map((p) => (
                    <div
                      key={p.id}
                      className={`product-item${selectedId === p.id ? " selected" : ""}`}
                      data-id={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => select(p)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          select(p);
                        }
                      }}
                    >
                      <div>
                        <span className="product-name">{p.name}</span>
                        {p.isPopular ? (
                          <span className="badge-popular ms-2">
                            <Icon name="star" className="me-1" />
                            Popular
                          </span>
                        ) : null}
                        <small className="d-block text-muted">{p.companyName || "No Company"}</small>
                      </div>
                      <span className="product-rate">{p.rate ? `₹${p.rate}` : "-"}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            {hint ? (
              <div className="alert alert-info small py-2 mt-3 mb-0" id="saved-hint" role="status">
                {hint}
              </div>
            ) : null}

            <div className="section-divider" id="divider" style={{ display: editing ? "block" : "none" }}></div>

            {/* STEP 2: Edit Form */}
            <div id="edit-section" ref={editSection} style={{ display: editing ? "block" : "none" }}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="form-label text-primary fw-bold mb-0">
                  {" "}
                  <Icon name="pen-to-square" className="me-2" />
                  Edit Product{" "}
                </span>
                <button type="button" className="btn btn-sm btn-outline-secondary" id="cancelEditBtn" onClick={cancelEdit}>
                  <Icon name="xmark" className="me-1" />
                  Cancel
                </button>
              </div>

              <form id="updateProductForm" onSubmit={onSubmit}>
                <input type="hidden" id="productId" value={fields.productId} />

                <div className="row g-4">
                  <div className="col-12">
                    <label className="form-label" htmlFor="name">
                      Product Name
                    </label>
                    <input type="text" className="form-control" id="name" required value={fields.name} onChange={(e) => set("name", e.target.value)} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label" htmlFor="companyName">
                      Company Name
                    </label>
                    <input type="text" className="form-control" id="companyName" value={fields.companyName} onChange={(e) => set("companyName", e.target.value)} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label" htmlFor="content">
                      Content
                    </label>
                    <input type="text" className="form-control" id="content" value={fields.content} onChange={(e) => set("content", e.target.value)} />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label" htmlFor="form">
                      Form
                    </label>
                    <input type="text" className="form-control" id="form" placeholder="Tablet, Syrup..." value={fields.form} onChange={(e) => set("form", e.target.value)} />
                  </div>

                  <div className="col-md-4">
                    <label className="form-label" htmlFor="mg">
                      Strength/MG
                    </label>
                    <input type="text" className="form-control" id="mg" value={fields.mg} onChange={(e) => set("mg", e.target.value)} />
                  </div>

                  <div className="col-md-4 d-flex align-items-end">
                    <div className="form-check">
                      <input className="form-check-input" type="checkbox" id="isPopular" checked={fields.isPopular} onChange={(e) => set("isPopular", e.target.checked)} />
                      <label className="form-check-label" htmlFor="isPopular">
                        {" "}
                        <Icon name="star" className="text-warning me-1" /> Popular Product{" "}
                      </label>
                    </div>
                  </div>

                  <div className="col-md-6">
                    <label className="form-label" htmlFor="mrp">
                      MRP (₹)
                    </label>
                    <input type="number" className="form-control" id="mrp" step="0.01" value={fields.mrp} onChange={(e) => set("mrp", e.target.value)} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label" htmlFor="rate">
                      Rate (₹)
                    </label>
                    <input type="number" className="form-control" id="rate" step="0.01" value={fields.rate} onChange={(e) => set("rate", e.target.value)} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label" htmlFor="unitOfSale">
                      Unit of Sale
                    </label>
                    <input type="text" className="form-control" id="unitOfSale" placeholder="Box, Strip, Bottle..." value={fields.unitOfSale} onChange={(e) => set("unitOfSale", e.target.value)} />
                  </div>

                  <div className="col-md-6">
                    <label className="form-label" htmlFor="unitName">
                      Unit Name
                    </label>
                    <input type="text" className="form-control" id="unitName" placeholder="Tablet, Capsule, ML..." value={fields.unitName} onChange={(e) => set("unitName", e.target.value)} />
                  </div>

                  <div className="col-12">
                    <label className="form-label" htmlFor="imageUrl">
                      Image URL
                    </label>
                    <input type="url" className="form-control" id="imageUrl" placeholder="https://..." value={fields.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} />
                  </div>
                </div>

                <div className="d-flex justify-content-between gap-2 mt-4">
                  <button type="button" className="btn btn-outline-danger rounded-pill px-4" id="deleteBtn" disabled={deleting} onClick={onDelete}>
                    {deleting ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Deleting...
                      </>
                    ) : (
                      <>
                        <Icon name="trash" className="me-2" />
                        Delete
                      </>
                    )}
                  </button>
                  <button type="submit" className="btn btn-primary rounded-pill px-4" style={{ background: "var(--brand-primary)", border: "none" }} disabled={updating}>
                    {updating ? (
                      <>
                        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Updating...
                      </>
                    ) : (
                      <>
                        <Icon name="save" className="me-2" />
                        Update Product
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="text-center mt-3">
            <Link href="/catlogue" className="text-decoration-none text-muted small">
              Back to Catalog
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

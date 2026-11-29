// Firestore writes for the admin pages. The product document shapes are exactly the old ones (brief 3.4).
import { arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import type { ParsedProduct } from "@/lib/parse-bulk";
import { firebase } from "./client";

const COLLECTION = "catlogue";

/** Every product, with the document name as the id (never the stored `id` field). */
export async function fetchProducts(): Promise<AdminProduct[]> {
  const snapshot = await getDocs(collection(firebase().db, COLLECTION));
  return snapshot.docs.map((d) => ({ ...(d.data() as Omit<AdminProduct, "id">), id: d.id }));
}

export type AdminProduct = {
  id: string;
  name: string;
  companyName?: string;
  content?: string;
  form?: string;
  mg?: string;
  isPopular?: boolean;
  mrp?: number | null;
  rate?: number | null;
  unitOfSale?: string;
  unitName?: string;
  imageUrl?: string | null;
};

/** Add: name, companyName, content, form, mg, mrp, rate, unitOfSale, unitName, imageUrl, id, createdAt. No isPopular. */
export async function addProduct(product: ParsedProduct) {
  const docRef = doc(collection(firebase().db, COLLECTION)); // auto-gen ID
  await setDoc(docRef, {
    ...product,
    id: docRef.id, // store auto ID inside document
    createdAt: serverTimestamp(),
  });
  return docRef;
}

export type ProductUpdate = {
  name: string;
  companyName: string;
  content: string;
  form: string;
  mg: string;
  isPopular: boolean;
  mrp: number | null;
  rate: number | null;
  unitOfSale: string;
  unitName: string;
  imageUrl: string | null;
};

/** Update: the form fields + updatedAt. */
export async function updateProduct(docId: string, productData: ProductUpdate) {
  return updateDoc(doc(firebase().db, COLLECTION, docId), {
    ...productData,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteProduct(docId: string) {
  return deleteDoc(doc(firebase().db, COLLECTION, docId));
}

export async function getProductById(docId: string) {
  const snap = await getDoc(doc(firebase().db, COLLECTION, docId));
  return snap.exists() ? { ...snap.data(), id: snap.id } : null;
}

/** New (Phase 7): tells the public site that the catalogue changed. Never undoes the product write. */
export async function bumpCatalogueVersion(opts: { deletedId?: string } = {}) {
  await setDoc(
    doc(firebase().db, "meta", "catalogue"),
    { version: serverTimestamp(), ...(opts.deletedId ? { deletedIds: arrayUnion(opts.deletedId) } : {}) },
    { merge: true },
  );
}

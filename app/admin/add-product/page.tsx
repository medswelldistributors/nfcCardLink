import type { Metadata } from "next";
import { AddProductForm } from "@/components/admin/AddProductForm";

export const metadata: Metadata = { title: "Add Product" };

export default function AddProductPage() {
  return (
    <div className="page-admin-add">
      <AddProductForm />
    </div>
  );
}

import type { Metadata } from "next";
import { UpdateProductForm } from "@/components/admin/UpdateProductForm";

export const metadata: Metadata = { title: "Update Product" };

export default function UpdateProductPage() {
  return (
    <div className="page-admin-update">
      <UpdateProductForm />
    </div>
  );
}

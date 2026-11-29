import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";
import "@/styles/admin.css";

export const metadata: Metadata = {
  title: "Admin Login",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <div className="page-login">
      <LoginForm />
      <footer className="container text-center py-3 border-top">
        <p className="mb-0 text-muted" style={{ fontSize: "0.8rem" }}>
          Developed by <strong>Parmar Aayush</strong>
        </p>
      </footer>
    </div>
  );
}

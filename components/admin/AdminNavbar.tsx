"use client";
// legacy/adminNavbar.js: same links, active link, sticky shadow on scroll, mobile collapse, logout.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "firebase/auth";
import { Icon, type IconName } from "@/components/ui/Icon";
import { firebase, FIREBASE_TARGET } from "@/lib/firebase/client";

const LINKS: { href: string; label: string; icon: IconName; page: string }[] = [
  { href: "/", label: "Home", icon: "home", page: "home" },
  { href: "/catlogue", label: "Catalogue", icon: "list", page: "catalogue" },
  { href: "/admin/add-product", label: "Add Product", icon: "plus", page: "addProduct" },
  { href: "/admin/update-product", label: "Update Product", icon: "edit", page: "updateProduct" },
  { href: "/admin/help", label: "Help", icon: "circle-question", page: "help" },
];

export function AdminNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled((window.pageYOffset || document.documentElement.scrollTop) > 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("scroll", onScroll);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const logout = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      await signOut(firebase().auth);
      router.replace("/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <nav className={`navbar navbar-expand-lg admin-navbar${scrolled ? " scrolled" : ""}`} id="admin-navbar">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" href="/">
          <Icon name="pills" className="me-2" style={{ color: "var(--brand-secondary)" }} />
          MedsWell Admin
          {process.env.NODE_ENV === "development" ? (
            <span className={`badge ms-2 ${FIREBASE_TARGET === "EMULATOR" ? "bg-success" : "bg-danger"}`} style={{ fontSize: "0.65rem" }} id="firebase-target-badge">
              {FIREBASE_TARGET}
            </span>
          ) : null}
        </Link>

        <button className="navbar-toggler" type="button" aria-controls="adminNavbar" aria-expanded={open} aria-label="Toggle navigation" onClick={() => setOpen((o) => !o)}>
          <span className="navbar-toggler-icon">
            <Icon name="bars" />
          </span>
        </button>

        <div className={`collapse navbar-collapse${open ? " show" : ""}`} id="adminNavbar">
          <ul className="navbar-nav ms-auto">
            {LINKS.map((l) => (
              <li className="nav-item" key={l.href}>
                <Link className={`nav-link${pathname === l.href ? " active" : ""}`} href={l.href} data-page={l.page} onClick={() => setOpen(false)}>
                  {" "}
                  <Icon name={l.icon} className="me-2" />
                  {l.label}{" "}
                </Link>
              </li>
            ))}
            <li className="nav-item">
              <a className="nav-link text-danger" href="#" id="logoutBtn" onClick={logout}>
                {" "}
                <Icon name="right-from-bracket" className="me-2" />
                Logout{" "}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  );
}

// The developer credit, copied exactly from each old page (the two pages use different email spellings;
// both are kept as they were), plus one row of crawl links (D15).
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

const DEV_WHATSAPP =
  "https://wa.me/918154818652?text=Hello%2C%20I'm%20interested%20in%20your%20digital%20solutions%20(like%20websites%2C%20etc.).";

function SiteLinks({ className = "" }: { className?: string }) {
  return (
    <nav aria-label="Site" className={className}>
      <Link href="/" className="text-muted">
        Home
      </Link>
      <span className="mx-1 text-muted" aria-hidden="true">
        ·
      </span>
      <Link href="/catlogue" className="text-muted">
        Catalogue
      </Link>
      <span className="mx-1 text-muted" aria-hidden="true">
        ·
      </span>
      <Link href="/companies" className="text-muted">
        Companies
      </Link>
    </nav>
  );
}

/** legacy/index.html footer block. */
export function HomeFooter() {
  return (
    <div className="text-center py-3 mb-3 px-3">
      <SiteLinks className="small mb-2" />
      <small className="text-muted">
        Developed by <strong style={{ whiteSpace: "nowrap" }}>Parmar Aayush</strong> <br className="d-sm-none" />{" "}
        <a href={DEV_WHATSAPP} className="text-dark text-decoration-none" target="_blank" rel="noopener noreferrer" style={{ whiteSpace: "nowrap" }}>
          {" "}
          <Icon name="whatsapp" /> +91 8154818652{" "}
        </a>{" "}
        <span className="mx-1">|</span>{" "}
        <a href="mailto:parmaraush1816@gmail.com" className="text-dark text-decoration-none" style={{ whiteSpace: "nowrap" }}>
          {" "}
          <Icon name="envelope" /> Email{" "}
        </a>
      </small>
    </div>
  );
}

/** legacy/catlogue.html footer block. Used by the catalogue, product and company pages. */
export function CatalogueFooter() {
  return (
    <footer className="container text-center py-4 mt-5 border-top">
      <p className="text-muted mb-2">&copy; 2025 MedsWell. All Rights Reserved.</p>
      <SiteLinks className="small mb-2" />
      <p className="mb-0" style={{ fontSize: "0.9rem" }}>
        Developed by <strong style={{ whiteSpace: "nowrap" }}>Parmar Aayush</strong> <br className="d-sm-none" />{" "}
        <a href={DEV_WHATSAPP} className="text-decoration-none text-dark" target="_blank" rel="noopener noreferrer" style={{ whiteSpace: "nowrap" }}>
          <Icon name="whatsapp" /> +91 8154818652
        </a>{" "}
        <span className="mx-1 d-none d-sm-inline">|</span>{" "}
        <a href="mailto:parmarayush1816@gmail.com" className="text-decoration-none text-dark" style={{ whiteSpace: "nowrap" }}>
          {" "}
          <Icon name="envelope" /> Email{" "}
        </a>
      </p>
    </footer>
  );
}

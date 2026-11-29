// Server-rendered page links under the list: Prev, a compact list of numbers, Next. All real links.
import Link from "next/link";

const pageHref = (base: string, n: number) => (n === 1 ? base : `${base}/page/${n}`);

/** 1 … (page-2 … page+2) … last */
function compact(page: number, pages: number): (number | "gap")[] {
  const out: (number | "gap")[] = [];
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 2) out.push(n);
    else if (out[out.length - 1] !== "gap") out.push("gap");
  }
  return out;
}

export function Pagination({ base, page, pages }: { base: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Catalogue pages" className="mt-5">
      <ul className="pagination justify-content-center flex-wrap">
        <li className={`page-item${page === 1 ? " disabled" : ""}`}>
          {page > 1 ? (
            <Link className="page-link" href={pageHref(base, page - 1)} prefetch={false} rel="prev">
              Prev
            </Link>
          ) : (
            <span className="page-link">Prev</span>
          )}
        </li>
        {compact(page, pages).map((n, i) =>
          n === "gap" ? (
            <li key={`gap-${i}`} className="page-item disabled">
              <span className="page-link">…</span>
            </li>
          ) : (
            <li key={n} className={`page-item${n === page ? " active" : ""}`}>
              <Link className="page-link" href={pageHref(base, n)} prefetch={false} aria-current={n === page ? "page" : undefined}>
                {n}
              </Link>
            </li>
          ),
        )}
        <li className={`page-item${page === pages ? " disabled" : ""}`}>
          {page < pages ? (
            <Link className="page-link" href={pageHref(base, page + 1)} prefetch={false} rel="next">
              Next
            </Link>
          ) : (
            <span className="page-link">Next</span>
          )}
        </li>
      </ul>
    </nav>
  );
}

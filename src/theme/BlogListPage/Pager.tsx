import React from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import type { ListMetadata } from "./types";
import styles from "./styles.module.scss";

/** First, last and the pages around the current one; `null` marks a gap. */
function pageList(current: number, total: number): (number | null)[] {
  const wanted = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 2) wanted.add(3);
  if (current >= total - 1) wanted.add(total - 2);
  const pages = [...wanted].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  pages.forEach((n, i) => {
    if (i > 0 && n - pages[i - 1] > 1) out.push(null);
    out.push(n);
  });
  return out;
}

export default function Pager({ metadata }: { metadata: ListMetadata }) {
  const { page, totalPages, previousPage, nextPage, permalink } = metadata;
  if (totalPages <= 1) return null;

  // Page 1 lives at the blog root, page N at <root>/page/N.
  const root = permalink.replace(/\/page\/\d+\/?$/, "");
  const href = (n: number) => (n === 1 ? root : `${root}/page/${n}`);

  return (
    <nav className={styles.Pager} aria-label="Pagination">
      <span className={styles.Mono}>
        Page {page} of {totalPages}
      </span>
      <div className={styles.PagerLinks}>
        {previousPage && (
          <Link to={previousPage} className={clsx(styles.Btn, styles.BtnOutline, styles.PagerPrev)}>
            ← Previous
          </Link>
        )}
        {pageList(page, totalPages).map((n, i) =>
          n === null ? (
            <span key={`gap-${i}`} className={styles.PagerGap} aria-hidden="true">
              …
            </span>
          ) : (
            <Link
              key={n}
              to={href(n)}
              className={clsx(styles.PagerNumber, n === page && styles.PagerCurrent)}
              aria-current={n === page ? "page" : undefined}
              aria-label={`Page ${n}`}
            >
              {n}
            </Link>
          )
        )}
        {nextPage && (
          <Link to={nextPage} className={clsx(styles.Btn, styles.BtnOutline, styles.PagerNext)}>
            Next →
          </Link>
        )}
      </div>
    </nav>
  );
}

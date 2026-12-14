import React, { useId, useMemo, useState } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import { useThemeConfig } from "@docusaurus/theme-common";
import { useFilteredAndTreeifiedTOC, useTOCHighlight } from "@docusaurus/theme-common/internal";
import styles from "./styles.module.scss";

interface Heading {
  id: string;
  value: string;
  children: Heading[];
}

interface Props {
  toc: readonly { id: string; value: string; level: number }[];
  minHeadingLevel?: number;
  maxHeadingLevel?: number;
}

function Chevron() {
  return (
    <svg className={styles.TocChevron} width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4.63843 9.11184L10.5968 15.0702C10.7068 15.1802 10.8534 15.2352 11.0001 15.2352C11.1468 15.2352 11.2934 15.1802 11.4034 15.0702L17.3618 9.11184L16.5551 8.30518L11.0001 13.8602L5.44509 8.30518L4.63843 9.11184Z"
      />
    </svg>
  );
}

function Items({ items, sub }: { items: Heading[]; sub?: boolean }) {
  return (
    <ul className={sub ? styles.TocSub : undefined}>
      {items.map((heading) => (
        <li key={heading.id}>
          <Link
            to={`#${heading.id}`}
            className={clsx(styles.TocLink, sub && styles.TocSubLink)}
            // Heading HTML produced by the Markdown pipeline, as in the stock TOC.
            dangerouslySetInnerHTML={{ __html: heading.value }}
          />
          {heading.children.length > 0 && <Items items={heading.children} sub />}
        </li>
      ))}
    </ul>
  );
}

/**
 * "On this page" rail. Sticky beside the prose on wide screens; a closed
 * disclosure above the post on narrow ones, so a long outline never pushes
 * the first paragraph off the screen.
 */
export default function Toc({ toc, minHeadingLevel: min, maxHeadingLevel: max }: Props) {
  const { tableOfContents } = useThemeConfig();
  const minHeadingLevel = min ?? tableOfContents.minHeadingLevel;
  const maxHeadingLevel = max ?? tableOfContents.maxHeadingLevel;
  const [open, setOpen] = useState(false);
  const listId = useId();

  const tree: Heading[] = useFilteredAndTreeifiedTOC({ toc, minHeadingLevel, maxHeadingLevel });

  const highlight = useMemo(
    () => ({
      linkClassName: styles.TocLink,
      linkActiveClassName: styles.TocLinkActive,
      minHeadingLevel,
      maxHeadingLevel,
    }),
    [minHeadingLevel, maxHeadingLevel]
  );
  useTOCHighlight(highlight);

  if (tree.length === 0) return null;

  return (
    <aside className={styles.Toc}>
      <nav className={clsx(styles.TocNav, open && styles.TocOpen)} aria-label="On this page">
        <p className={clsx(styles.Mono, styles.TocLabel)}>On this page</p>
        <button
          type="button"
          className={clsx(styles.Mono, styles.TocToggle)}
          aria-expanded={open}
          aria-controls={listId}
          onClick={() => setOpen((v) => !v)}
        >
          On this page
          <Chevron />
        </button>
        <div id={listId} className={styles.TocList}>
          <Items items={tree} />
        </div>
      </nav>
    </aside>
  );
}

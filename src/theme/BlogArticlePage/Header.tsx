import React, { useEffect, useRef, useState } from "react";
import Link from "@docusaurus/Link";
import useDocusaurusContext from "@docusaurus/useDocusaurusContext";
import { useBlogPost } from "@docusaurus/plugin-content-blog/client";
import BlogCover, { type CoverSpec } from "@site/src/components/BlogCover";
import { formats } from "@site/blog/taxonomy";
import Mark from "../BlogListPage/Mark";
import styles from "./styles.module.scss";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** "Nov 26, 2026", the same form the blog index uses. */
export function formatDate(date: Date) {
  return DATE_FORMAT.format(date);
}

function initials(name: string) {
  const words = name.trim().split(/\s+/);
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return letters.map((w) => w.charAt(0).toUpperCase()).join("");
}

function CopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // No clipboard access (insecure context, permission denied): leave the
      // label alone rather than claim a copy that did not happen.
      return;
    }
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <button type="button" className={styles.Copy} onClick={copy}>
      <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span>
    </button>
  );
}

/** Breadcrumb, title, description, byline and the post's cover. */
export default function Header() {
  const { metadata, assets } = useBlogPost();
  const { siteConfig } = useDocusaurusContext();
  const { title, description, date, readingTime, authors, permalink, frontMatter } = metadata;

  const format = formats.find((f) => f.id === frontMatter.format);
  // Same defaults as validateCover in plugins/blog-plugin.js.
  const cover: CoverSpec | null = frontMatter.cover
    ? { theme: "white", size: "lg", ...frontMatter.cover }
    : null;
  const hasCover = Boolean(cover || frontMatter.coverImage);

  return (
    <>
      <nav className={styles.Crumbs} aria-label="Breadcrumb">
        <Mark className={styles.MarkFluoro} />
        <Link to="/blog">Blog</Link>
        {format && (
          <>
            <span aria-hidden="true">/</span>
            <Link to={`/blog?format=${format.id}`} className={styles.CrumbCurrent}>
              {format.label}
            </Link>
          </>
        )}
      </nav>

      <header className={styles.Header}>
        <div className={styles.HeaderMain}>
          <h1 className={styles.Title}>{title}</h1>
          {description && <p className={styles.Deck}>{description}</p>}

          <div className={styles.Byline}>
            <div className={styles.Authors}>
              {authors.map((author, i) => {
                const image = assets.authorsImageUrls[i] ?? author.imageURL;
                return (
                  <div className={styles.Author} key={author.key ?? author.name ?? i}>
                    {image ? (
                      <img
                        className={styles.Avatar}
                        src={image}
                        alt=""
                        width={40}
                        height={40}
                        decoding="async"
                      />
                    ) : (
                      <span className={styles.Avatar} aria-hidden="true">
                        {initials(author.name ?? "IOMETE")}
                      </span>
                    )}
                    <div>
                      <div className={styles.AuthorName}>{author.name}</div>
                      {author.title && <div>{author.title}</div>}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className={styles.Meta}>
              <span className={styles.Mono}>
                <time dateTime={date}>{formatDate(new Date(date))}</time>
                {readingTime !== undefined && ` · ${Math.max(1, Math.ceil(readingTime))} min read`}
              </span>
              <CopyLink url={siteConfig.url + permalink} />
            </div>
          </div>
        </div>

        {hasCover && (
          <div className={styles.Cover}>
            <BlogCover
              cover={cover}
              image={frontMatter.coverImage}
              fallbackKicker={format?.label}
              eager
            />
          </div>
        )}
      </header>
    </>
  );
}

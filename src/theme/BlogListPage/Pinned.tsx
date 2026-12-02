import React, { useState } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import BlogCover from "@site/src/components/BlogCover";
import Mark from "./Mark";
import type { Labels, Post } from "./types";
import styles from "./styles.module.scss";

const pad = (n: number) => String(n).padStart(2, "0");

/** "Pinned by the team": one large post at a time, chosen from a rail of tabs. */
export default function Pinned({ posts, labels }: { posts: Post[]; labels: Labels }) {
  const [current, setCurrent] = useState(0);
  if (!posts.length) return null;

  const count = posts.length;
  const post = posts[Math.min(current, count - 1)];
  const step = (by: number) => setCurrent((i) => (i + by + count) % count);

  return (
    <section className={styles.Pinned} aria-label="Pinned posts">
      <div className={styles.PinnedHead}>
        <p className={styles.Eyebrow}>
          <Mark className={styles.MarkInk} />
          Pinned by the team
        </p>
        {count > 1 && (
          <div className={styles.PinnedNav}>
            <span className={clsx(styles.Mono, styles.PinnedCount)}>
              {pad(current + 1)} / {pad(count)}
            </span>
            <button
              type="button"
              className={styles.Arrow}
              aria-label="Previous pinned post"
              onClick={() => step(-1)}
            >
              ←
            </button>
            <button
              type="button"
              className={styles.Arrow}
              aria-label="Next pinned post"
              onClick={() => step(1)}
            >
              →
            </button>
          </div>
        )}
      </div>

      <article className={styles.Stage}>
        <Link to={post.href} className={styles.StageCover} tabIndex={-1} aria-hidden="true">
          <BlogCover
            cover={post.cover}
            image={post.image}
            fallbackKicker={labels.format[post.format]}
            eager
          />
        </Link>
        <div className={styles.StageBody}>
          <div className={styles.StageMeta}>
            <span className={styles.Chip}>{labels.topic[post.topic]}</span>
            <span className={styles.Mono}>
              {labels.format[post.format]} · {post.date}
            </span>
          </div>
          <h2 className={styles.StageTitle}>{post.title}</h2>
          <p className={styles.StageExcerpt}>{post.excerpt}</p>
          <div className={styles.StageFoot}>
            <Link to={post.href} className={clsx(styles.Btn, styles.BtnSolid, styles.BtnLg)}>
              Read post →
            </Link>
            <span className={styles.Small}>
              {post.byline}
              {post.read && ` · ${post.read}`}
            </span>
          </div>
        </div>
      </article>

      {count > 1 && (
        <div className={styles.Rail} role="group" aria-label="Choose a pinned post">
          {posts.map((pin, i) => (
            <button
              key={pin.href}
              type="button"
              className={clsx(styles.Tab, i === current && styles.TabOn)}
              aria-pressed={i === current}
              onClick={() => setCurrent(i)}
              onFocus={() => setCurrent(i)}
            >
              <span className={clsx(styles.Mono, styles.TabMeta)}>
                <span className={styles.TabNumber}>{pad(i + 1)}</span>
                <span>{labels.format[pin.format]}</span>
              </span>
              <span className={styles.TabTitle}>{pin.title}</span>
              <span className={styles.Mono}>{pin.date}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

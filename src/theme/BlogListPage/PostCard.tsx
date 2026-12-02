import React from "react";
import Link from "@docusaurus/Link";
import BlogCover from "@site/src/components/BlogCover";
import type { Labels, Post } from "./types";
import styles from "./styles.module.scss";

interface Props {
  post: Post;
  labels: Labels;
}

/** Grid view: cover, date and topic, title, excerpt, byline. */
export function PostCard({ post, labels }: Props) {
  return (
    <Link to={post.href} className={styles.Card}>
      <BlogCover cover={post.cover} image={post.image} fallbackKicker={labels.format[post.format]} />
      <div className={styles.CardMeta}>
        <span className={styles.Mono}>{post.date}</span>
        <span className={styles.Chip}>{labels.topic[post.topic]}</span>
      </div>
      <h3 className={styles.CardTitle}>{post.title}</h3>
      <p className={styles.CardExcerpt}>{post.excerpt}</p>
      <div className={styles.CardFoot}>
        <span>
          {post.byline}
          {post.read && ` · ${post.read}`}
        </span>
        <span className={styles.Go} aria-hidden="true">
          →
        </span>
      </div>
    </Link>
  );
}

/** List view: one dense row per post. */
export function PostRow({ post, labels }: Props) {
  return (
    <Link to={post.href} className={styles.Row}>
      <span className={styles.Mono}>{post.date}</span>
      <span className={styles.RowMain}>
        <span className={styles.RowTitle}>{post.title}</span>
        <span className={styles.RowExcerpt}>{post.excerpt}</span>
      </span>
      <span>
        <span className={styles.Chip}>{labels.topic[post.topic]}</span>
      </span>
      <span className={styles.Small}>{post.read}</span>
      <span className={styles.Go} aria-hidden="true">
        →
      </span>
    </Link>
  );
}

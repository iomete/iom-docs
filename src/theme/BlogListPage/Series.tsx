import React from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import Mark from "./Mark";
import type { Post, SeriesDef } from "./types";
import styles from "./styles.module.scss";

const SHOWN = 3;

export interface SeriesGroup extends SeriesDef {
  posts: Post[];
}

/** Series cards: the first three posts of each, and a link to the rest. */
export default function Series({ groups, blogRoot }: { groups: SeriesGroup[]; blogRoot: string }) {
  if (!groups.length) return null;

  return (
    <section className={styles.Series} aria-label="Series">
      <div className={styles.Wrap}>
        <div className={clsx(styles.Split, styles.SeriesHead)}>
          <div>
            <p className={styles.Eyebrow}>
              <Mark className={styles.MarkFluoro} />
              Series
            </p>
            <h2 className={styles.H2}>Go deeper on one topic.</h2>
          </div>
          <p className={clsx(styles.Lede, styles.LedeText)}>Related posts, grouped by subject.</p>
        </div>

        <div className={styles.Grid}>
          {groups.map((group) => (
            <article key={group.id} className={clsx(styles.SeriesCard, styles[`fam-${group.color}`])}>
              <div className={styles.SeriesTop}>
                <p className={clsx(styles.Mono, styles.SeriesCount)}>
                  <Mark className={styles.MarkFluoro} />
                  Series · {group.posts.length} posts
                </p>
                <h3 className={styles.SeriesTitle}>{group.title}</h3>
                <p className={styles.SeriesSub}>{group.subtitle}</p>
              </div>
              <div className={styles.SeriesList}>
                {group.posts.slice(0, SHOWN).map((post) => (
                  <Link key={post.href} to={post.href} className={styles.SeriesItem}>
                    <span className={styles.Mono}>{post.date}</span>
                    <span className={styles.SeriesItemTitle}>{post.title}</span>
                    <span className={styles.SeriesRead}>Read →</span>
                  </Link>
                ))}
                {group.posts.length > SHOWN && (
                  <div className={styles.SeriesFoot}>
                    <Link
                      to={`${blogRoot}?series=${group.id}`}
                      className={clsx(styles.Btn, styles.BtnOutline, styles.BtnLg)}
                    >
                      View all {group.posts.length} →
                    </Link>
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

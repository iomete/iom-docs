import React, { useEffect, useMemo, useRef } from "react";
import clsx from "clsx";
import Mark from "./Mark";
import Pager from "./Pager";
import Pinned from "./Pinned";
import { PostCard, PostRow } from "./PostCard";
import Series, { type SeriesGroup } from "./Series";
import Subscribe from "./Subscribe";
import { useFilters } from "./useFilters";
import type { BlogIndex, Labels, ListMetadata, Post } from "./types";
import styles from "./styles.module.scss";

function GridIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path
        d="M2.5 2.5h4.5v4.5h-4.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5h-4.5zM9 9h4.5v4.5H9z"
        fill="none"
        stroke="currentColor"
      />
    </svg>
  );
}

function ListIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
      <path d="M2 3.5h12M2 8h12M2 12.5h12" fill="none" stroke="currentColor" />
    </svg>
  );
}

function bySeriesOrder(a: Post, b: Post) {
  return (a.seriesOrder ?? Infinity) - (b.seriesOrder ?? Infinity) || a.ts - b.ts;
}

export default function Page({ metadata, index }: { metadata: ListMetadata; index: BlogIndex }) {
  const { filters, setFilters, clear, active, view, setView } = useFilters();
  const postsRef = useRef<HTMLElement>(null);
  const { posts, perPage } = index;
  const { page } = metadata;
  const blogRoot = metadata.permalink.replace(/\/page\/\d+\/?$/, "");

  const labels: Labels = useMemo(
    () => ({
      topic: Object.fromEntries(index.topics.map((t) => [t.id, t.label])),
      format: Object.fromEntries(index.formats.map((f) => [f.id, f.label])),
    }),
    [index]
  );

  const pinned = useMemo(
    () => posts.filter((p) => p.pinned != null).sort((a, b) => a.pinned! - b.pinned!),
    [posts]
  );

  const seriesGroups: SeriesGroup[] = useMemo(
    () =>
      index.series
        .map((s) => ({ ...s, posts: posts.filter((p) => p.series === s.id).sort(bySeriesOrder) }))
        .filter((s) => s.posts.length > 0),
    [index.series, posts]
  );

  // Unfiltered, the list is this route's page of posts. Any filter switches
  // to matches from the whole blog and the pager steps aside.
  const shown = useMemo(() => {
    if (!active) return posts.slice((page - 1) * perPage, page * perPage);
    const q = filters.q.trim().toLowerCase();
    const matches = posts.filter(
      (p) =>
        (!filters.topic || p.topic === filters.topic) &&
        (!filters.format || p.format === filters.format) &&
        (!filters.series || p.series === filters.series) &&
        (!q ||
          [p.title, p.excerpt, labels.topic[p.topic], labels.format[p.format], p.byline]
            .join(" ")
            .toLowerCase()
            .includes(q))
    );
    return filters.series ? [...matches].sort(bySeriesOrder) : matches;
  }, [active, filters, posts, page, perPage, labels]);

  // A link into a series ("View all 8 →") lands on the list, not the page top.
  useEffect(() => {
    if (filters.series) postsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [filters.series]);

  const first = (page - 1) * perPage + 1;
  const resultLabel = active
    ? `${shown.length} ${shown.length === 1 ? "post matches" : "posts match"}`
    : page === 1
      ? `Showing ${shown.length} of ${posts.length}`
      : `Showing ${first}–${first + shown.length - 1} of ${posts.length}`;

  const activeSeries = index.series.find((s) => s.id === filters.series);

  return (
    <div className={styles.Page}>
      <div className={styles.Wrap}>
        <section className={clsx(styles.Split, styles.Intro)}>
          <div>
            <p className={styles.Eyebrow}>
              <Mark className={styles.MarkFluoro} />
              IOMETE blog
            </p>
            <h1 className={styles.H1}>Engineering notes on the self-hosted lakehouse</h1>
          </div>
          <div className={clsx(styles.Lede, styles.IntroLede)}>
            <p className={styles.LedeText}>
              Architecture, Apache Iceberg, Kubernetes and data sovereignty – how IOMETE is built
              and how to run it.
            </p>
            <a className={clsx(styles.Btn, styles.BtnOutline)} href="#subscribe">
              Subscribe ↓
            </a>
          </div>
        </section>
      </div>

      {/* Outside the wrapper: the carousel is as wide as the window. */}
      {page === 1 && <Pinned posts={pinned} labels={labels} />}

      <div className={styles.Wrap}>
        <section
          ref={postsRef}
          id="posts"
          className={clsx(styles.Posts, page > 1 && styles.PostsTight)}
          aria-label="All posts"
        >
          <div className={styles.PostsHead}>
            <div className={styles.PostsTitle}>
              <h2 className={styles.H2Small}>All posts</h2>
              <span className={styles.Mono} aria-live="polite">
                {resultLabel}
              </span>
            </div>
            <div className={styles.Tools}>
              <label className={styles.Search}>
                <span className={styles.SrOnly}>Search posts</span>
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                  <circle cx="7" cy="7" r="4.5" fill="none" stroke="currentColor" />
                  <path d="M10.5 10.5 14 14" fill="none" stroke="currentColor" />
                </svg>
                <input
                  type="search"
                  placeholder="Search posts"
                  value={filters.q}
                  onChange={(event) => setFilters({ q: event.target.value })}
                />
              </label>
              <label className={styles.Select}>
                <span className={styles.SrOnly}>Format</span>
                <select
                  value={filters.format}
                  onChange={(event) => setFilters({ format: event.target.value })}
                >
                  <option value="">All formats</option>
                  {index.formats.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                  <path d="M3.5 6l4.5 4.5L12.5 6" fill="none" stroke="currentColor" />
                </svg>
              </label>
              <div className={styles.ViewToggle} role="group" aria-label="View">
                <button
                  type="button"
                  className={clsx(styles.ViewBtn, view === "grid" && styles.ViewOn)}
                  aria-pressed={view === "grid"}
                  onClick={() => setView("grid")}
                >
                  <GridIcon />
                  Grid
                </button>
                <button
                  type="button"
                  className={clsx(styles.ViewBtn, view === "list" && styles.ViewOn)}
                  aria-pressed={view === "list"}
                  onClick={() => setView("list")}
                >
                  <ListIcon />
                  List
                </button>
              </div>
            </div>
          </div>

          <div className={styles.Topics} role="group" aria-label="Topic">
            <button
              type="button"
              className={clsx(styles.TopicChip, !filters.topic && styles.TopicOn)}
              aria-pressed={!filters.topic}
              onClick={() => setFilters({ topic: "" })}
            >
              All topics
            </button>
            {index.topics
              .filter((t) => t.chip)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={clsx(styles.TopicChip, filters.topic === t.id && styles.TopicOn)}
                  aria-pressed={filters.topic === t.id}
                  onClick={() => setFilters({ topic: filters.topic === t.id ? "" : t.id })}
                >
                  {t.label}
                </button>
              ))}
            {activeSeries && (
              <button
                type="button"
                className={clsx(styles.TopicChip, styles.TopicOn)}
                aria-label={`Remove series filter: ${activeSeries.title}`}
                onClick={() => setFilters({ series: "" })}
              >
                Series: {activeSeries.title} ×
              </button>
            )}
            {active && (
              <button type="button" className={styles.Clear} onClick={clear}>
                Clear filters
              </button>
            )}
          </div>

          {shown.length === 0 ? (
            <div className={styles.NoResults}>
              <p className={styles.NoResultsTitle}>No posts match these filters.</p>
              <p className={styles.Small}>Try another topic or clear the search.</p>
            </div>
          ) : view === "grid" ? (
            <div className={styles.Grid}>
              {shown.map((post) => (
                <PostCard key={post.href} post={post} labels={labels} />
              ))}
            </div>
          ) : (
            <div className={styles.Rows}>
              {shown.map((post) => (
                <PostRow key={post.href} post={post} labels={labels} />
              ))}
            </div>
          )}

          {!active && <Pager metadata={metadata} />}
        </section>
      </div>

      <Series groups={seriesGroups} blogRoot={blogRoot} />
      <Subscribe />
    </div>
  );
}

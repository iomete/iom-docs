import React, { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import BlogCover from "@site/src/components/BlogCover";
import Mark from "./Mark";
import type { Labels, Post } from "./types";
import styles from "./styles.module.scss";

/** How long each pinned post stays on stage while auto-advancing. */
const DURATION_MS = 7000;
/** Hovering a tab switches to it after this pause, so a pass-over does not. */
const HOVER_DELAY_MS = 140;

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * "Pinned by the team": one large post on stage, chosen from a rail of cover
 * tabs. The stage advances by itself every seven seconds, with the time left
 * shown as a progress bar on the current tab and in the header.
 *
 * It only advances while it can be watched: not while the pointer is over
 * the section, not after the reader presses Pause, not while it is scrolled
 * out of view (so it never moves the page under someone reading the list
 * below), and not at all for readers who ask for reduced motion.
 */
export default function Pinned({ posts, labels }: { posts: Post[]; labels: Labels }) {
  const count = posts.length;
  const [current, setCurrent] = useState(0);
  // Bumped on every change, so the progress bar and the stage fade restart
  // even when the same post is picked again.
  const [turn, setTurn] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const elapsed = useRef(0);
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const canAuto = count > 1 && !reducedMotion;
  const playing = mounted && canAuto && !hovered && !held && inView;

  const go = useCallback((index: number) => {
    clearTimeout(hoverTimer.current);
    setCurrent(index);
    setTurn((t) => t + 1);
  }, []);

  useEffect(() => {
    setMounted(true);
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(query.matches);
    sync();
    query.addEventListener("change", sync);

    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.25,
    });
    if (sectionRef.current) observer.observe(sectionRef.current);

    return () => {
      query.removeEventListener("change", sync);
      observer.disconnect();
      clearTimeout(hoverTimer.current);
    };
  }, []);

  // A new turn starts the clock from zero. Declared before the timer effect
  // so it runs after that effect's cleanup and before its next start.
  useEffect(() => {
    elapsed.current = 0;
  }, [turn]);

  // The timer keeps the time already spent on this post, so pausing and
  // resuming continues the countdown instead of restarting it. The progress
  // bars pause through `animation-play-state` and stay in step.
  useEffect(() => {
    if (!playing) return undefined;
    const started = Date.now();
    const timer = setTimeout(
      () => go((current + 1) % count),
      Math.max(0, DURATION_MS - elapsed.current)
    );
    return () => {
      clearTimeout(timer);
      elapsed.current += Date.now() - started;
    };
  }, [playing, turn, current, count, go]);

  if (!count) return null;

  const post = posts[Math.min(current, count - 1)];
  const playState = { animationPlayState: playing ? "running" : "paused" } as const;
  // The fill runs only once the timer exists, so the two start together.
  const running = mounted && canAuto;

  return (
    <section
      ref={sectionRef}
      className={styles.Pinned}
      aria-label="Pinned posts"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className={styles.PinnedHead}>
        <p className={styles.Eyebrow}>
          <Mark className={styles.MarkInk} />
          Pinned by the team
        </p>
        {count > 1 && (
          <div className={styles.PinnedNav}>
            <span className={styles.Segments} aria-hidden="true">
              {posts.map((pin, i) => (
                <span key={pin.href} className={styles.Segment}>
                  {i < current && <span className={styles.SegmentFull} />}
                  {i === current &&
                    (running ? (
                      <span key={turn} className={styles.Progress} style={playState} />
                    ) : (
                      <span className={styles.SegmentFull} />
                    ))}
                </span>
              ))}
            </span>
            <span className={clsx(styles.Mono, styles.PinnedCount)}>
              {pad(current + 1)} / {pad(count)}
            </span>
            {running && (
              <button
                type="button"
                className={clsx(styles.Arrow, styles.PauseBtn, styles.Mono)}
                aria-pressed={held}
                onClick={() => setHeld((h) => !h)}
              >
                {held ? "Play" : "Pause"}
              </button>
            )}
            <button
              type="button"
              className={styles.Arrow}
              aria-label="Previous pinned post"
              onClick={() => go((current - 1 + count) % count)}
            >
              ←
            </button>
            <button
              type="button"
              className={styles.Arrow}
              aria-label="Next pinned post"
              onClick={() => go((current + 1) % count)}
            >
              →
            </button>
          </div>
        )}
      </div>

      {/* Alternating two identical animations restarts the fade on each turn;
          the first render (turn 0) is not animated. */}
      <article
        className={clsx(styles.Stage, turn > 0 && (turn % 2 ? styles.FadeA : styles.FadeB))}
      >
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
          {posts.map((pin, i) => {
            const on = i === current;
            const pick = () => {
              if (!on) go(i);
            };
            return (
              <button
                key={pin.href}
                type="button"
                className={clsx(styles.Tab, on && styles.TabOn)}
                aria-pressed={on}
                onClick={pick}
                onFocus={pick}
                onMouseEnter={() => {
                  clearTimeout(hoverTimer.current);
                  hoverTimer.current = setTimeout(pick, HOVER_DELAY_MS);
                }}
                onMouseLeave={() => clearTimeout(hoverTimer.current)}
              >
                <span className={styles.TabCover}>
                  <BlogCover
                    cover={pin.cover}
                    image={pin.image}
                    fallbackKicker={labels.format[pin.format]}
                  />
                </span>
                <span className={clsx(styles.Mono, styles.TabMeta)}>
                  <span className={styles.TabNumber}>{pad(i + 1)}</span>
                  <span>{labels.format[pin.format]}</span>
                </span>
                <span className={styles.TabTitle}>{pin.title}</span>
                {on && running && (
                  <span className={styles.TabTrack}>
                    <span key={turn} className={styles.Progress} style={playState} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

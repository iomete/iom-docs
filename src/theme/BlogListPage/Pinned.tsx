import React, { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import Link from "@docusaurus/Link";
import BlogCover from "@site/src/components/BlogCover";
import Mark from "./Mark";
import type { Labels, Post } from "./types";
import styles from "./styles.module.scss";

/** How long each pinned post stays in the middle while auto-advancing. */
const DURATION_MS = 7000;
/** A horizontal drag longer than this, in pixels, counts as a swipe. */
const SWIPE_PX = 40;

const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * "Pinned by the team": a carousel as wide as the window. One post sits in
 * the middle at full size, with the previous and next ones showing dimmed at
 * either edge. It advances by itself every seven seconds, with the time left
 * drawn in the current dash under the cards.
 *
 * The carousel has no end. `pos` only ever counts up or down, and the cards
 * drawn are the five around it, each keyed by its own position, so a card
 * slides to its new place and a new one enters from beyond the edge.
 *
 * It only advances while it can be watched: not while the pointer is over
 * the section, not after the reader presses Pause, not while it is scrolled
 * out of view (so it never moves the page under someone reading the list
 * below), and not at all for readers who ask for reduced motion.
 */
export default function Pinned({ posts, labels }: { posts: Post[]; labels: Labels }) {
  const count = posts.length;
  const [pos, setPos] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [held, setHeld] = useState(false);
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  const sectionRef = useRef<HTMLElement>(null);
  const elapsed = useRef(0);
  const touchX = useRef<number | null>(null);

  const canAuto = count > 1 && !reducedMotion;
  const playing = mounted && canAuto && !hovered && !held && inView;

  const step = useCallback((delta: number) => setPos((p) => p + delta), []);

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
    };
  }, []);

  // A new post starts the clock from zero. Declared before the timer effect
  // so it runs after that effect's cleanup and before its next start.
  useEffect(() => {
    elapsed.current = 0;
  }, [pos]);

  // The timer keeps the time already spent on this post, so pausing and
  // resuming continues the countdown instead of restarting it. The progress
  // bar pauses through `animation-play-state` and stays in step.
  useEffect(() => {
    if (!playing) return undefined;
    const started = Date.now();
    const timer = setTimeout(() => step(1), Math.max(0, DURATION_MS - elapsed.current));
    return () => {
      clearTimeout(timer);
      elapsed.current += Date.now() - started;
    };
  }, [playing, pos, step]);

  if (!count) return null;

  const current = mod(pos, count);
  const playState = { animationPlayState: playing ? "running" : "paused" } as const;
  // The fill runs only once the timer exists, so the two start together.
  const running = mounted && canAuto;

  // Two cards each side: the neighbours on show, and the ones beyond them
  // waiting off screen to slide in.
  const offsets = count > 1 ? [-2, -1, 0, 1, 2] : [0];

  /** Go to a post by its slot, the short way round. */
  const pick = (index: number) => {
    let delta = index - current;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    step(delta);
  };

  return (
    <section
      ref={sectionRef}
      className={styles.Pinned}
      aria-roledescription="carousel"
      aria-label="Pinned posts"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <p className={clsx(styles.Eyebrow, styles.PinnedHead)}>
        <Mark className={styles.MarkInk} />
        Pinned by the team
      </p>

      <div
        className={styles.Track}
        onTouchStart={(event) => {
          touchX.current = event.touches[0].clientX;
        }}
        onTouchEnd={(event) => {
          if (touchX.current == null || count < 2) return;
          const moved = event.changedTouches[0].clientX - touchX.current;
          touchX.current = null;
          if (Math.abs(moved) > SWIPE_PX) step(moved < 0 ? 1 : -1);
        }}
      >
        {offsets.map((offset) => {
          const at = pos + offset;
          const post = posts[mod(at, count)];
          const on = offset === 0;
          return (
            // A card at the side is a picture of the post, not a second copy
            // of it: hidden from assistive tech and the tab order, and a
            // click anywhere on it brings it to the middle.
            <div
              key={at}
              className={clsx(styles.Slide, !on && styles.SlideOff)}
              style={{ "--pin-offset": offset } as React.CSSProperties}
              aria-hidden={!on}
              onClick={on ? undefined : () => step(offset)}
            >
              <article className={styles.Stage}>
                <Link to={post.href} className={styles.StageCover} tabIndex={-1} aria-hidden="true">
                  <BlogCover
                    cover={post.cover}
                    image={post.image}
                    fallbackKicker={labels.format[post.format]}
                    eager={on && pos === 0}
                  />
                </Link>
                <div className={styles.StageBody}>
                  <div className={styles.StageMeta}>
                    <span className={styles.Chip}>{labels.topic[post.topic]}</span>
                    <span className={styles.Mono}>{labels.format[post.format]}</span>
                  </div>
                  <h2 className={styles.StageTitle}>{post.title}</h2>
                  <p className={styles.StageExcerpt}>{post.excerpt}</p>
                  <p className={clsx(styles.Mono, styles.StageByline)}>
                    {post.read && `${post.read} · `}
                    {post.date}
                  </p>
                  <div className={styles.StageFoot}>
                    <Link
                      to={post.href}
                      className={clsx(styles.Btn, styles.BtnSolid, styles.BtnLg)}
                      tabIndex={on ? undefined : -1}
                    >
                      Read post →
                    </Link>
                  </div>
                </div>
              </article>
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <div className={styles.PinnedNav}>
          <button
            type="button"
            className={styles.Arrow}
            aria-label="Previous pinned post"
            onClick={() => step(-1)}
          >
            ←
          </button>
          <div className={styles.Dashes} role="group" aria-label="Choose a pinned post">
            {posts.map((pin, i) => {
              const active = i === current;
              return (
                <button
                  key={pin.href}
                  type="button"
                  className={clsx(styles.Dash, active && styles.DashOn)}
                  aria-label={`${i + 1} of ${count}: ${pin.title}`}
                  aria-current={active ? "true" : undefined}
                  onClick={active ? undefined : () => pick(i)}
                >
                  <span className={styles.DashTrack}>
                    {active && running && (
                      <span key={pos} className={styles.Progress} style={playState} />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={styles.Arrow}
            aria-label="Next pinned post"
            onClick={() => step(1)}
          >
            →
          </button>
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
        </div>
      )}
    </section>
  );
}

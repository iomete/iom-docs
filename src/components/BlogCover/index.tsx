import React from "react";
import clsx from "clsx";
import useBaseUrl from "@docusaurus/useBaseUrl";
import styles from "./styles.module.scss";

export interface CoverFigure {
  /** Path under static/, e.g. img/blog/covers/air-gapped.svg */
  image?: string;
  bars?: { label: string; value: number; highlight?: boolean }[];
  code?: string[];
}

export interface CoverSpec {
  theme: "white" | "stone" | "lake" | "apricot" | "racing" | "reef" | "geode" | "dark";
  size: "xl" | "lg" | "md" | "sm" | "xs";
  kicker?: string | null;
  big: string;
  caption?: string | null;
  figure?: CoverFigure | null;
}

interface Props {
  /** Typographic cover from the post's `cover` frontmatter. */
  cover?: CoverSpec | null;
  /** Legacy `coverImage` path, used when the post has no `cover`. */
  image?: string | null;
  /** Kicker shown when the cover does not set its own (the post's format). */
  fallbackKicker?: string;
  /** True for the one cover that is the page's LCP element. */
  eager?: boolean;
}

const COMMENT = /^\s*(--|#|\/\/)/;

/**
 * A 16:9 post cover. Drawn from text (kicker, headline, caption, optional
 * figure pane) so covers stay sharp at any size and need no image editor.
 * Every length inside is a container-query unit, so the same markup works in
 * a 380px card and in the 680px pinned stage. Colours are fixed per theme and
 * do not follow the site's light/dark mode: a cover behaves like an image.
 */
export default function BlogCover({ cover, image, fallbackKicker, eager }: Props) {
  const base = useBaseUrl("/");

  if (!cover) {
    return (
      <div className={styles.Frame}>
        <div className={clsx(styles.Cover, styles.white)}>
          {image && (
            <img
              className={styles.Legacy}
              src={base + image}
              alt=""
              loading={eager ? "eager" : "lazy"}
              fetchPriority={eager ? "high" : undefined}
              decoding="async"
            />
          )}
        </div>
      </div>
    );
  }

  const { figure } = cover;
  const kicker = cover.kicker || fallbackKicker;

  return (
    <div className={styles.Frame}>
      <div className={clsx(styles.Cover, styles[cover.theme])} aria-hidden="true">
        {cover.theme === "dark" && (
          <>
            <img
              className={styles.Hex}
              src={base + "img/blog/covers/hex.svg"}
              alt=""
              loading={eager ? "eager" : "lazy"}
              decoding="async"
            />
            <div className={styles.HexFade} />
          </>
        )}

        <div className={styles.Text}>
          <span className={styles.Kicker}>{kicker}</span>
          <div>
            <div className={clsx(styles.Big, styles[`size-${cover.size}`])}>{cover.big}</div>
            {cover.caption && <div className={styles.Caption}>{cover.caption}</div>}
          </div>
        </div>

        {figure && (
          <div className={clsx(styles.Figure, figure.code && styles.FigureCode)}>
            {figure.image && (
              <img
                className={styles.FigureImg}
                src={base + figure.image}
                alt=""
                loading={eager ? "eager" : "lazy"}
                decoding="async"
              />
            )}
            {figure.bars && (
              <div className={styles.Bars}>
                {figure.bars.map((bar) => (
                  <div className={styles.Bar} key={bar.label}>
                    <span className={styles.BarLabel}>{bar.label}</span>
                    <div
                      className={clsx(styles.BarFill, bar.highlight && styles.BarHighlight)}
                      style={{ width: `${bar.value}%` }}
                    />
                  </div>
                ))}
              </div>
            )}
            {figure.code && (
              <div className={styles.Code}>
                {figure.code.map((line, i) => (
                  <div key={i} className={clsx(COMMENT.test(line) && styles.CodeDim)}>
                    {line || " "}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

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
 * The one exception is the `dark` theme, whose background steps darker in
 * dark mode so it does not merge with the #202020 page behind it.
 *
 * It is built from spans only, so it is valid inside a button (the pinned
 * rail on the blog index); the stylesheet gives each one its display.
 */
export default function BlogCover({ cover, image, fallbackKicker, eager }: Props) {
  const base = useBaseUrl("/");

  if (!cover) {
    return (
      <span className={styles.Frame}>
        <span className={clsx(styles.Cover, styles.white)}>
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
        </span>
      </span>
    );
  }

  const { figure } = cover;
  const kicker = cover.kicker || fallbackKicker;

  return (
    <span className={styles.Frame}>
      <span className={clsx(styles.Cover, styles[cover.theme])} aria-hidden="true">
        {cover.theme === "dark" && (
          <>
            <img
              className={styles.Hex}
              src={base + "img/blog/covers/hex.svg"}
              alt=""
              loading={eager ? "eager" : "lazy"}
              decoding="async"
            />
            <span className={styles.HexFade} />
          </>
        )}

        <span className={styles.Text}>
          <span className={styles.Kicker}>{kicker}</span>
          <span className={styles.Headline}>
            <span className={clsx(styles.Big, styles[`size-${cover.size}`])}>{cover.big}</span>
            {cover.caption && <span className={styles.Caption}>{cover.caption}</span>}
          </span>
        </span>

        {figure && (
          <span className={clsx(styles.Figure, figure.code && styles.FigureCode)}>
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
              <span className={styles.Bars}>
                {figure.bars.map((bar) => (
                  <span className={styles.Bar} key={bar.label}>
                    <span className={styles.BarLabel}>{bar.label}</span>
                    <span
                      className={clsx(styles.BarFill, bar.highlight && styles.BarHighlight)}
                      style={{ width: `${bar.value}%` }}
                    />
                  </span>
                ))}
              </span>
            )}
            {figure.code && (
              <span className={styles.Code}>
                {figure.code.map((line, i) => (
                  <span key={i} className={clsx(styles.CodeLine, COMMENT.test(line) && styles.CodeDim)}>
                    {line || " "}
                  </span>
                ))}
              </span>
            )}
          </span>
        )}
      </span>
    </span>
  );
}

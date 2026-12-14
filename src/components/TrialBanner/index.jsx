import React from "react";
import { DEMO_PATH, FREE_TRIAL_PATH } from "../DemoCta/paths";
import "./style.scss";

export const TRIAL_COPY = {
  eyebrow: "Self-hosted data lakehouse",
  title: "Try IOMETE free for 60 days.",
  body: "Full access to the platform with no vCPU cap. It runs on your own infrastructure, so your data never leaves your network.",
  primary: "Start free trial",
  secondary: "Talk to a data architect",
};

// Docs keep the DemoCta `ref`/`cta` convention; blog keeps the BlogCTA UTM
// convention with its own medium, so the banner and the slim in-article CTA
// can be told apart in analytics.
function query(placement, page) {
  if (placement === "blog") {
    const campaign = encodeURIComponent(page || "blog");
    return `?utm_source=blog&utm_medium=end_of_post_banner&utm_campaign=${campaign}`;
  }
  const ref = encodeURIComponent(`docs-${page || "page"}`);
  return `?ref=${ref}&cta=trial-banner-end`;
}

// An SVG arrow rather than the "→" glyph, which sits below the text's
// optical centre in Inter.
function Arrow() {
  return (
    <svg
      className="trial-banner__arrow"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/**
 * The site's call-to-action banner: a card on the page surface with a faint
 * hex grid on the right, a stacked eyebrow, title and body, and a fluoro
 * button with a text link beside it. Presentational only, so every CTA that
 * is a banner (the trial banner below, DemoCta) looks the same.
 *
 * `primary` and `secondary` are `{ label, href, type }`; `type` becomes
 * `data-cta-type` for analytics.
 */
export function CtaBanner({
  eyebrow,
  title,
  body,
  primary,
  secondary,
  className,
  label,
  ...rest
}) {
  return (
    <aside
      className={["trial-banner", className].filter(Boolean).join(" ")}
      aria-label={label}
      {...rest}
    >
      <div className="trial-banner__copy">
        <p className="trial-banner__eyebrow">
          <svg
            className="trial-banner__mark"
            viewBox="0 0 8.5 8.5"
            aria-hidden="true"
          >
            <path d="M.32,8.5h5.55c.15,0,.29-.08.37-.21l2.21-3.83c.08-.13.08-.29,0-.43L6.23.21c-.08-.13-.22-.21-.37-.21H.32c-.18,0-.32.14-.32.32v7.86c0,.18.14.32.32.32Z" />
          </svg>
          {eyebrow}
        </p>
        <p className="trial-banner__title">{title}</p>
        <p className="trial-banner__body">{body}</p>
        <div className="trial-banner__actions">
          <a
            className="iomete-btn trial-banner__btn"
            data-cta-type={primary.type}
            href={primary.href}
          >
            {primary.label}
            <Arrow />
          </a>
          {secondary && (
            <a
              className="trial-banner__link"
              data-cta-type={secondary.type}
              href={secondary.href}
            >
              <span className="trial-banner__label">{secondary.label}</span>
              <Arrow />
            </a>
          )}
        </div>
      </div>
    </aside>
  );
}

/**
 * 60-day free trial banner, appended to the end of blog posts and docs pages
 * by plugins/remark-trial-banner.js. On blog posts it is an addition to the
 * slim in-article BlogCTA, not a replacement.
 */
export default function TrialBanner({ page, placement = "docs" }) {
  const q = query(placement, page);

  return (
    <CtaBanner
      className={`trial-banner--${placement}`}
      data-cta="trial-banner"
      label="IOMETE 60-day free trial"
      eyebrow={TRIAL_COPY.eyebrow}
      title={TRIAL_COPY.title}
      body={TRIAL_COPY.body}
      primary={{ label: TRIAL_COPY.primary, href: FREE_TRIAL_PATH + q, type: "free" }}
      secondary={{ label: TRIAL_COPY.secondary, href: DEMO_PATH + q, type: "demo" }}
    />
  );
}

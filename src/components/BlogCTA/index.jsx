import React from "react";
import Link from "@docusaurus/Link";
import { useBlogPost } from "@docusaurus/plugin-content-blog/client";
import { VARIANTS, selectVariant, withUtm } from "./variants";
import "./style.scss";

const BLOG_PATH = "/resources/blog/";

// Same shape the variant selector expects, derived from the post being rendered.
function toIndexShape(metadata = {}, frontMatter = {}) {
  const slug = (metadata.permalink || "")
    .replace(/\/$/, "")
    .replace(new RegExp(`^${BLOG_PATH}`), "");

  return {
    slug,
    title: metadata.title || "",
    description: metadata.description || "",
    keywords: (frontMatter.keywords || []).map((k) => String(k).toLowerCase()),
    tags: (frontMatter.tags2 || []).map((t) => String(t).toLowerCase()),
    cta: frontMatter.cta,
    ctaLink: frontMatter.ctaLink,
  };
}

/**
 * Presentational CTA. Takes the post explicitly, so it can render outside a
 * blog post page (e.g. a preview) without touching blog context.
 */
export function BlogCTAView({ post, variant }) {
  if (!post) return null;

  const key = variant && VARIANTS[variant] ? variant : selectVariant(post);
  const content = VARIANTS[key];
  if (!content) return null;

  const href = withUtm(post.ctaLink || content.primary.href, post.slug);

  return (
    <aside className={`blog-cta blog-cta--${key}`} data-cta-variant={key}>
      <div className="blog-cta__copy">
        <p className="blog-cta__eyebrow">
          <svg className="blog-cta__mark" viewBox="0 0 8.5 8.5" aria-hidden="true">
            <path d="M.32,8.5h5.55c.15,0,.29-.08.37-.21l2.21-3.83c.08-.13.08-.29,0-.43L6.23.21c-.08-.13-.22-.21-.37-.21H.32c-.18,0-.32.14-.32.32v7.86c0,.18.14.32.32.32Z" />
          </svg>
          {content.eyebrow}
        </p>
        <p className="blog-cta__body">{content.line}</p>
      </div>
      <Link className="blog-cta__link" to={href}>
        {content.primary.label}
        <span className="blog-cta__arrow" aria-hidden="true">
          →
        </span>
      </Link>
    </aside>
  );
}

/**
 * Slim in-article call to action. Placed mid-post by plugins/remark-blog-cta.js
 * (or by hand in MDX). One line of copy, one link: it should read as a note in
 * the text, never as a banner.
 *
 * Both placements render inside the blog post body, so BlogPostProvider is
 * always present and the hook is called unconditionally at the top level.
 * Use BlogCTAView to render with an explicit post outside that provider.
 */
export default function BlogCTA({ variant }) {
  const { metadata, frontMatter } = useBlogPost();
  return (
    <BlogCTAView post={toIndexShape(metadata, frontMatter)} variant={variant} />
  );
}

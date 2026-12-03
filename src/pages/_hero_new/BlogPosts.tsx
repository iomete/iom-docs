import React from "react";
import Link from "@docusaurus/Link";
import { usePluginData } from "@docusaurus/useGlobalData";
import BlogCover, { type CoverSpec } from "@site/src/components/BlogCover";

/** One pinned post, as plugins/blog-plugin.js publishes it in global data. */
interface PinnedPost {
  title: string;
  href: string;
  date: string;
  /** The format's label ("Deep dive"), not its id. */
  format: string;
  cover: CoverSpec | null;
  image: string | null;
}

/** The home page has room for three; the blog index shows every slot. */
const SHOWN = 3;

/**
 * The first posts pinned on the blog index ("Pinned by the team"), in slot
 * order. Pinning or unpinning a post in its frontmatter updates both places.
 */
function BlogPosts() {
  const { pinned = [] } = (usePluginData("docusaurus-plugin-content-blog") ?? {}) as {
    pinned?: PinnedPost[];
  };

  const posts = pinned.slice(0, SHOWN);
  if (!posts.length) return null;

  return (
    <div className="mt-[52px]">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="mb-0">From the Blog</h2>
        <Link to="/blog" className="text-sm whitespace-nowrap">
          All posts →
        </Link>
      </div>

      {/* A swipeable row on phones, so the covers do not push Community
          a screen further down; a grid from the sm breakpoint up. */}
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0">
        {posts.map((post) => (
          <Link
            key={post.href}
            to={post.href}
            className="group flex flex-col shrink-0 w-[78%] sm:w-auto snap-start border border-solid border-[var(--border-primary)] hover:border-[var(--border-secondary)] dark:bg-[var(--base-950--80)] rounded-[3px] overflow-hidden text-inherit hover:no-underline"
          >
            {/* Edge to edge: three across leaves each cover ~250px, and an
                inset would shrink it until captions break mid-word. */}
            <BlogCover cover={post.cover} image={post.image} fallbackKicker={post.format} />
            <div className="p-4 flex flex-col gap-2">
              <p className="mb-0 text-xs leading-4 text-[var(--base-500)]">
                {post.format} · {post.date}
              </p>
              <h3 className="mb-0 text-base leading-snug group-hover:underline">{post.title}</h3>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default BlogPosts;

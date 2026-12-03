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

      {/* Three across only from xl: below that (the docs sidebar narrows the
          page at 997px) the cards get too narrow for an inset cover, so they
          sit in a swipeable row at a fixed width instead. */}
      <div className="flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 xl:grid xl:grid-cols-3 xl:overflow-visible xl:pb-0">
        {posts.map((post) => (
          <Link
            key={post.href}
            to={post.href}
            className="group flex flex-col gap-4 p-4 shrink-0 w-[min(78%,280px)] xl:w-auto snap-start border border-solid border-[var(--border-primary)] hover:border-[var(--border-secondary)] dark:bg-[var(--base-950--80)] rounded-[3px] text-inherit hover:no-underline"
          >
            {/* Inset by the card's padding, as on the blog index, so the cover
                lines up with the text and its border does not double the
                card's. Three across still leaves each cover ~230px; much
                narrower and captions start breaking mid-word. */}
            <BlogCover cover={post.cover} image={post.image} fallbackKicker={post.format} />
            <div className="flex flex-col gap-2">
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

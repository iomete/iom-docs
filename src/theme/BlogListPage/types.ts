import type { CoverSpec } from "@site/src/components/BlogCover";

/** One entry of the index built by plugins/blog-plugin.js. */
export interface Post {
  title: string;
  excerpt: string;
  href: string;
  /** Formatted at build time ("Sep 7, 2026") so server and client agree. */
  date: string;
  ts: number;
  topic: string;
  format: string;
  byline: string;
  read: string;
  cover: CoverSpec | null;
  image: string | null;
  pinned: number | null;
  series: string | null;
  seriesOrder: number | null;
}

export interface SeriesDef {
  id: string;
  title: string;
  subtitle: string;
  color: "lake" | "racing" | "stone" | "apricot" | "reef" | "geode";
}

export interface BlogIndex {
  perPage: number;
  topics: { id: string; label: string; chip: boolean }[];
  formats: { id: string; label: string }[];
  series: SeriesDef[];
  posts: Post[];
}

/** The stock paginated-list metadata Docusaurus passes to the route. */
export interface ListMetadata {
  page: number;
  totalPages: number;
  totalCount: number;
  permalink: string;
  previousPage?: string;
  nextPage?: string;
  blogTitle: string;
  blogDescription: string;
}

export interface Labels {
  topic: Record<string, string>;
  format: Record<string, string>;
}

import React from "react";
import clsx from "clsx";
import Head from "@docusaurus/Head";
import useBaseUrl from "@docusaurus/useBaseUrl";
import { HtmlClassNameProvider, ThemeClassNames } from "@docusaurus/theme-common";
import { BlogPostProvider, useBlogPost } from "@docusaurus/plugin-content-blog/client";
import { blogPostContainerID } from "@docusaurus/utils-common";
import Layout from "@theme/Layout";
import MDXContent from "@theme/MDXContent";
import ContentVisibility from "@theme/ContentVisibility";
import BlogPostPaginator from "@theme/BlogPostPaginator";
import BlogPostPageMetadata from "@theme/BlogPostPage/Metadata";
import BlogPostPageStructuredData from "@theme/BlogPostPage/StructuredData";
import Header, { formatDate } from "./Header";
import Toc from "./Toc";
import styles from "./styles.module.scss";

const DEFAULT_SHARE_IMAGE = "IOMETE-og-blog.png";

function Updated() {
  const { lastUpdatedAt, lastUpdatedBy } = useBlogPost().metadata;
  if (!lastUpdatedAt) return null;
  const date = new Date(lastUpdatedAt);
  return (
    <p className={styles.Updated}>
      Last updated <time dateTime={date.toISOString()}>{formatDate(date)}</time>
      {lastUpdatedBy && ` by ${lastUpdatedBy}`}
    </p>
  );
}

function Article({ children }: { children: React.ReactNode }) {
  const { metadata, toc } = useBlogPost();
  const { frontMatter, nextItem, prevItem } = metadata;
  const baseUrl = useBaseUrl("/");
  const showToc = !frontMatter.hide_table_of_contents && toc.length > 0;

  return (
    <Layout>
      {!frontMatter.image && (
        <Head>
          <meta property="og:image" content={baseUrl + DEFAULT_SHARE_IMAGE} />
          <meta name="twitter:image" content={baseUrl + DEFAULT_SHARE_IMAGE} />
        </Head>
      )}
      <main className={styles.Page}>
        <div className={styles.Wrap}>
          <ContentVisibility metadata={metadata} />
          <article>
            <Header />
            <div className={styles.Body}>
              {/* plugins/remark-blog-layout.js shapes what renders in here:
                  one `.blog-prose` box, then the full-width tail (trial
                  banner, FAQ). The container itself draws no box, so those
                  and the rail below are all cells of the same grid. The id
                  is what the feed generator reads the post body from. */}
              <div id={blogPostContainerID} className={styles.Content}>
                <MDXContent>{children}</MDXContent>
              </div>
              {showToc && (
                <Toc
                  toc={toc}
                  minHeadingLevel={frontMatter.toc_min_heading_level}
                  maxHeadingLevel={frontMatter.toc_max_heading_level}
                />
              )}
              <Updated />
            </div>
          </article>
          {(nextItem || prevItem) && (
            <div className={styles.Pager}>
              <BlogPostPaginator nextItem={nextItem} prevItem={prevItem} />
            </div>
          )}
        </div>
      </main>
    </Layout>
  );
}

/**
 * The blog post page. Routed for the blog only (`blogPostComponent` in
 * docusaurus.config.js); glossary entries keep the stock BlogPostPage.
 */
export default function BlogArticlePage({ content: BlogPostContent }) {
  return (
    <BlogPostProvider content={BlogPostContent} isBlogPostPage>
      <HtmlClassNameProvider
        className={clsx(ThemeClassNames.wrapper.blogPages, ThemeClassNames.page.blogPostPage)}
      >
        <BlogPostPageMetadata />
        <BlogPostPageStructuredData />
        <Article>
          <BlogPostContent />
        </Article>
      </HtmlClassNameProvider>
    </BlogPostProvider>
  );
}

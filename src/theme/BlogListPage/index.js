import clsx from "clsx";
import { PageMetadata, HtmlClassNameProvider, ThemeClassNames } from "@docusaurus/theme-common";
import Layout from "@theme/Layout";
import Head from "@docusaurus/Head";
import Page from "./Page";

function BlogListPageMetadata({ metadata }) {
  const canonicalUrl = "https://iomete.com" + metadata.permalink;

  return (
    <>
      <Head>
        <link rel="canonical" href={canonicalUrl}></link>
        <meta property="og:url" content={canonicalUrl} />
      </Head>
      <PageMetadata
        title={metadata.blogTitle}
        description={metadata.blogDescription}
        image="IOMETE-og-blog.png"
      >
        <meta property="twitter:description" content={metadata.blogDescription} />
      </PageMetadata>
    </>
  );
}

// Routed by plugins/blog-plugin.js, which adds the `index` prop (every listed
// post plus the taxonomy) to the stock paginated list route.
export default function BlogListPage({ metadata, index }) {
  return (
    <HtmlClassNameProvider
      className={clsx(ThemeClassNames.wrapper.blogPages, ThemeClassNames.page.blogListPage)}
    >
      <BlogListPageMetadata metadata={metadata} />
      <Layout>
        <Page metadata={metadata} index={index} />
      </Layout>
    </HtmlClassNameProvider>
  );
}

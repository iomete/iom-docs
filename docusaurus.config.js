// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import { themes as prismThemes } from "prism-react-renderer";
import userGuideRedirects from "./userGuideRedirects.js";
import { DEMO_PATH } from "./src/components/DemoCta/paths.js";

// Injects width/height into <Img> usages at build time so images reserve
// their space before loading (CLS fix). See plugins/remark-image-dimensions.js
const remarkImageDimensions = require("./plugins/remark-image-dimensions");
// Places the slim in-article CTA in the middle of blog posts.
const remarkBlogCTA = require("./plugins/remark-blog-cta");
// Appends the 60-day free trial banner to blog posts and docs pages. See plugins/remark-trial-banner.js
const remarkTrialBanner = require("./plugins/remark-trial-banner");
// Splits a blog post into its prose and its full-width tail (trial banner,
// FAQ) for the post page layout. See plugins/remark-blog-layout.js
const remarkBlogLayout = require("./plugins/remark-blog-layout");
// Release-notes pages render version headings in JSX, so build their TOC from
// <Release> elements. See plugins/remark-release-toc.js
const remarkReleaseToc = require("./plugins/remark-release-toc");

const glossaryPlugin = [
  "@docusaurus/plugin-content-blog",
  {
    /**
     * Required for any multi-instance plugin
     */
    id: "glossary",
    blogSidebarCount: 0,
    /**
     * URL route for the blog section of your site.
     * *DO NOT* include a trailing slash.
     */
    routeBasePath: "glossary",
    /**
     * Path to data on filesystem relative to site dir.
     */
    path: "./glossary",
    blogListComponent: "/src/theme/GlossaryListPage/index.js",

    postsPerPage: "ALL",
    showReadingTime: false,

    onUntruncatedBlogPosts: "ignore",
    beforeDefaultRemarkPlugins: [remarkImageDimensions],
  },
];

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: "IOMETE",
  tagline: "The sovereign data platform",
  favicon: "favicon.png",

  // Set the production url of your site here
  url: "https://iomete.com",
  // Set the /<baseUrl>/ pathname under which your site is served
  // For GitHub pages deployment, it is often '/<projectName>/'
  baseUrl: "/resources/",

  // GitHub pages deployment config.
  // If you aren't using GitHub pages, you don't need these.
  // organizationName: 'facebook', // Usually your GitHub org/user name.
  // projectName: 'docusaurus', // Usually your repo name.

  onBrokenLinks: "throw",
  onBrokenAnchors: "throw",

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  // i18n: {
  //   defaultLocale: 'en',
  //   locales: ['en'],
  // },

  themes: ["docusaurus-theme-github-codeblock", "@docusaurus/theme-mermaid"],

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: "throw",
    },
  },
  clientModules: ["./src/gtagFallback.js"],
  presets: [
    [
      "classic",
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          routeBasePath: "/",
          sidebarPath: "./sidebars.js",
          breadcrumbs: true,
          beforeDefaultRemarkPlugins: [remarkImageDimensions, remarkTrialBanner],
          remarkPlugins: [remarkReleaseToc],
        },
        // The blog runs on plugins/blog-plugin.js (see `plugins` below), which
        // wraps the stock blog plugin to add the post index.
        blog: false,

        theme: {
          customCss: [
            "./src/css/custom.scss",
            "./src/css/fonts.css",
            require.resolve(
              "./node_modules/@ionic-internal/ionic-ds/dist/tokens/tokens.css"
            ),
          ],
        },
        googleTagManager: {
          containerId: "GTM-W4ZH33W",
        },
        // GA4 (G-YMX75JE2MY) is fired by the GTM container above via its
        // container-wide "Initialization - All Pages" tag. The standalone
        // @docusaurus/plugin-google-gtag was removed to stop G-YMX75JE2MY
        // being bootstrapped twice per page (duplicate gtag/js load +
        // double-counted events). GTM is now the sole GA4 mechanism.
        sitemap: {
          changefreq: "weekly",
          priority: 0.5,
          ignorePatterns: [
            "/docs/tags/**",
            "/blog/tags/**",
            "/glossary/tags/**",
            "/resources/docs/tags/**",
            "/resources/blog/tags/**",
            "/resources/glossary/tags/**",
            "/docs/data-policy/**",
            "/docs/user-guide/access-policy-management",
            "/docs/user-guide/serverless-spark-applications",
          ],
          filename: "sitemap.xml",
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      metadata: [
        { property: "og:image", content: "/resources/IOMETE-og-docs.png" },
        { property: "og:type", content: "article" },
        { property: "og:site_name", content: "IOMETE Documentation" },
        { name: "twitter:title", content: "IOMETE Documentation" },
        { name: "twitter:site", content: "IOMETE Documentation" },
        { name: "twitter:image", content: "/resources/IOMETE-og-docs.png" },
      ],
      mermaid: {
        theme: {
          light: "neutral",
        },
      },
      codeblock: {
        showGithubLink: false,
        githubLinkLabel: "View on GitHub",
        showRunmeLink: false,
        runmeLinkLabel: "Checkout via Runme",
      },
      navbar: {
        // title: 'My Site',
        logo: {
          alt: "IOMETE",
          src: `/logo-black.svg`,
          srcDark: `/logo-white.svg`,
          href: "https://iomete.com",
          target: "_self",
          // Intrinsic dimensions (svg viewBox is 800x138) so the img is
          // never counted as unsized; rendered size still comes from CSS.
          height: 22,
          width: 128,
        },
        items: [
          {
            type: "docSidebar",
            sidebarId: "getting_started",
            position: "left",
            label: "Getting Started",
          },
          {
            type: "docSidebar",
            sidebarId: "guides",
            docsPluginId: "user-guide",
            position: "left",
            label: "Guides",
          },
          {
            type: "docSidebar",
            sidebarId: "reference",
            position: "left",
            label: "Reference",
          },
          {
            type: "docSidebar",
            sidebarId: "integrations",
            position: "left",
            label: "Integrations",
          },
          {
            type: "docSidebar",
            sidebarId: "tutorials",
            position: "left",
            label: "Tutorials",
          },
          { to: "/blog", label: "Blog", position: "left" },
          {
            href: `${DEMO_PATH}?ref=docs-nav&cta=nav`,
            label: "Book a demo",
            position: "right",
            className: "navbar-demo-cta iomete-btn",
            target: "_self",
          },
          {
            type: "search",
            position: "right",
            className: "navbar-search",
          },
        ],
      },
      algolia: {
        appId: "A90PMTH5W5",
        apiKey: "3c9132c4cdf813a81e47299fde60c651",
        indexName: "iomete",
        contextualSearch: false,
        searchPagePath: false,
      },
      colorMode: {
        respectPrefersColorScheme: false,
      },

      prism: {
        theme: prismThemes.vsLight,
        darkTheme: prismThemes.vsDark,
        additionalLanguages: ["bash"],
      },

      zoom: {
        // CSS selector to apply the plugin to, defaults to '.markdown img'
        selector: ".markdown img",
        // Optional medium-zoom options
        // see: https://www.npmjs.com/package/medium-zoom#options
        config: {
          margin: 32,
          background: "rgba(0,0,0,0.6)",
          scrollOffset: 100,
        },
      },
    }),
  headTags: [
    // Archivo Variable — self-hosted brand display font (headings, above the
    // fold on every page), so it alone merits a preload. DM Mono (footer
    // eyebrows, blog card dates) is not preloaded on purpose: it's below the
    // fold and its metric-matched fallback makes the swap invisible.
    // The href must be the full /resources/... path (headTags hrefs are
    // emitted verbatim, without baseUrl) and must byte-match the url() in
    // src/css/fonts.css, or the browser downloads the font twice.
    {
      tagName: "link",
      attributes: {
        rel: "preload",
        href: "/resources/fonts/Archivo-Variable.woff2",
        as: "font",
        type: "font/woff2",
        crossorigin: "anonymous",
      },
    },
    // Inter — used by the landing hero and Tailwind font-inter/font-sans.
    // Loaded as head links instead of the old CSS @import so the fonts CSS
    // is discovered immediately rather than after the main stylesheet
    // downloads (kills a render-blocking request chain).
    {
      tagName: "link",
      attributes: { rel: "preconnect", href: "https://fonts.googleapis.com" },
    },
    {
      tagName: "link",
      attributes: {
        rel: "preconnect",
        href: "https://fonts.gstatic.com",
        crossorigin: "anonymous",
      },
    },
    {
      tagName: "link",
      attributes: {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap",
      },
    },
  ],
  plugins: [
    [
      '@docusaurus/plugin-content-docs',
      {
        id: 'user-guide',
        path: 'user-guide',
        routeBasePath: 'user-guide',
        sidebarPath: './sidebarsUserGuide.js',
        beforeDefaultRemarkPlugins: [remarkImageDimensions, remarkTrialBanner],
      },
    ],
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: userGuideRedirects,
      },
    ],
    [
      "./plugins/blog-plugin.js",
      {
        blogSidebarCount: 0,
        postsPerPage: 15,
        // Blog posts only; glossary entries keep the stock post page.
        blogPostComponent: "@site/src/theme/BlogArticlePage",
        showReadingTime: true,
        showLastUpdateTime: true,
        blogTitle: "IOMETE Blog",
        blogDescription:
          "Modern lakehouse platform built on Apache Iceberg and Apache Spark. Cloud, on-premises and hybrid deployment.",
        onUntruncatedBlogPosts: "ignore",
        beforeDefaultRemarkPlugins: [remarkImageDimensions, remarkBlogCTA, remarkTrialBanner],
        // After the default plugins, so it wraps the finished tree.
        remarkPlugins: [remarkBlogLayout],
      },
    ],
    "docusaurus-plugin-sass",
    "docusaurus-plugin-image-zoom",

    //tailwind
    async function myPlugin(context, options) {
      return {
        name: "docusaurus-tailwindcss",
        configurePostCss(postcssOptions) {
          // Appends TailwindCSS and AutoPrefixer.
          postcssOptions.plugins.push(require("tailwindcss"));
          postcssOptions.plugins.push(require("autoprefixer"));
          return postcssOptions;
        },
      };
    },

    // Glossary for production only. Comment the next line and uncomment `glossaryPlugin` to activate both modes.
    process.env.NODE_ENV === "production" && glossaryPlugin,
    // glossaryPlugin,

    // Generate llms-full.txt at build time
    require("./plugins/llms-txt-plugin"),
  ].filter(Boolean),
};

export default config;

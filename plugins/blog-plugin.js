/**
 * The stock blog plugin plus a post index for the blog index page.
 *
 * The index page (src/theme/BlogListPage) filters, searches, pins and groups
 * posts across the whole blog, but the stock plugin hands each paginated route
 * only its own 15 posts. This wrapper builds one slim JSON index of every
 * listed post and attaches it to each list route as a `index` prop. The JSON
 * is a single code-split chunk shared by all list pages, so docs pages never
 * load it (global data would ship it site-wide).
 *
 * It also validates each post's frontmatter against blog/taxonomy.js and
 * fails the build on a missing or unknown value, so a typo cannot ship a post
 * that no filter can find.
 */

const path = require("path");
const blogPluginExports = require("@docusaurus/plugin-content-blog");

const defaultBlogPlugin = blogPluginExports.default;

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function byline(authors) {
  const names = (authors || []).map((a) => a.name).filter(Boolean);
  if (names.length === 0) return "IOMETE";
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names[0]} +${names.length - 1}`;
}

function validateCover(cover, taxonomy, problems) {
  if (cover == null) return null;
  if (typeof cover !== "object" || Array.isArray(cover)) {
    problems.push("`cover` must be a map");
    return null;
  }
  const { theme = "white", size = "lg", kicker, big, caption, figure } = cover;
  if (!taxonomy.coverThemes.includes(theme)) {
    problems.push(`cover.theme "${theme}" is not one of ${taxonomy.coverThemes.join(", ")}`);
  }
  if (!taxonomy.coverSizes.includes(size)) {
    problems.push(`cover.size "${size}" is not one of ${taxonomy.coverSizes.join(", ")}`);
  }
  if (!big || typeof big !== "string") problems.push("cover.big is required");

  let fig = null;
  if (figure != null) {
    const kinds = ["image", "bars", "code"].filter((k) => figure[k] != null);
    if (kinds.length !== 1) {
      problems.push("cover.figure takes exactly one of image, bars, code");
    } else if (kinds[0] === "image") {
      fig = { image: String(figure.image) };
    } else if (kinds[0] === "bars") {
      const bars = Array.isArray(figure.bars) ? figure.bars : [];
      if (!bars.length || bars.some((b) => !b.label || !(b.value > 0 && b.value <= 100))) {
        problems.push("cover.figure.bars needs items with a label and a value from 1 to 100");
      }
      fig = {
        bars: bars.map((b) => ({ label: String(b.label), value: b.value, highlight: !!b.highlight })),
      };
    } else {
      const code = Array.isArray(figure.code) ? figure.code.map(String) : [];
      if (!code.length) problems.push("cover.figure.code needs a list of lines");
      fig = { code };
    }
  }
  return { theme, size, kicker: kicker ? String(kicker) : null, big: String(big || ""), caption: caption ? String(caption) : null, figure: fig };
}

function buildIndex(blogPosts, taxonomy, perPage) {
  const topicIds = taxonomy.topics.map((t) => t.id);
  const formatIds = taxonomy.formats.map((f) => f.id);
  const seriesIds = taxonomy.series.map((s) => s.id);
  const errors = [];
  const pinnedSeen = new Map();

  const posts = blogPosts
    .filter((post) => !post.metadata.unlisted)
    .map((post) => {
      const { metadata } = post;
      const fm = metadata.frontMatter || {};
      const problems = [];
      const source = metadata.source.replace(/^@site\//, "");

      if (!topicIds.includes(fm.topic)) {
        problems.push(`topic "${fm.topic}" is not one of ${topicIds.join(", ")}`);
      }
      if (!formatIds.includes(fm.format)) {
        problems.push(`format "${fm.format}" is not one of ${formatIds.join(", ")}`);
      }
      if (fm.series != null && !seriesIds.includes(fm.series)) {
        problems.push(`series "${fm.series}" is not one of ${seriesIds.join(", ")}`);
      }
      if (fm.pinned != null) {
        if (!Number.isInteger(fm.pinned) || fm.pinned < 1 || fm.pinned > taxonomy.pinnedSlots) {
          problems.push(`pinned must be a whole number from 1 to ${taxonomy.pinnedSlots}`);
        } else if (pinnedSeen.has(fm.pinned)) {
          problems.push(`pinned: ${fm.pinned} is already used by ${pinnedSeen.get(fm.pinned)}`);
        } else {
          pinnedSeen.set(fm.pinned, source);
        }
      }
      const cover = validateCover(fm.cover, taxonomy, problems);
      if (!cover && !fm.coverImage) problems.push("needs a `cover` (or a legacy `coverImage`)");

      if (problems.length) errors.push(`${source}\n${problems.map((p) => `    - ${p}`).join("\n")}`);

      const date = new Date(metadata.date);
      return {
        title: metadata.title,
        excerpt: metadata.description || "",
        href: metadata.permalink,
        date: DATE_FORMAT.format(date),
        ts: date.getTime(),
        topic: fm.topic,
        format: fm.format,
        byline: byline(metadata.authors),
        read: metadata.readingTime ? `${Math.max(1, Math.ceil(metadata.readingTime))} min read` : "",
        cover,
        image: cover ? null : fm.coverImage || null,
        pinned: fm.pinned ?? null,
        series: fm.series ?? null,
        seriesOrder: fm.series_order ?? null,
      };
    });

  if (errors.length) {
    throw new Error(
      `Blog frontmatter does not match blog/taxonomy.js (see internal_docs/blog-authoring.md):\n\n${errors.join("\n\n")}\n`
    );
  }

  return {
    perPage,
    topics: taxonomy.topics.map((t) => ({ id: t.id, label: t.label, chip: t.chip !== false })),
    formats: taxonomy.formats.map((f) => ({ id: f.id, label: f.label })),
    series: taxonomy.series.map((s) => ({ ...s })),
    posts,
  };
}

async function blogPluginExtended(context, options) {
  const instance = await defaultBlogPlugin(context, options);
  const taxonomyPath = path.join(context.siteDir, "blog", "taxonomy.js");

  return {
    ...instance,

    getPathsToWatch() {
      return [...(instance.getPathsToWatch?.() || []), taxonomyPath];
    },

    async contentLoaded(params) {
      const { content, actions } = params;
      // Re-read on every reload so `yarn start` picks up taxonomy edits.
      delete require.cache[require.resolve(taxonomyPath)];
      const taxonomy = require(taxonomyPath);

      const index = buildIndex(content.blogPosts, taxonomy, options.postsPerPage);
      const indexPath = await actions.createData(`blog-index-${options.id}.json`, index);

      // The docs home page (src/pages/_hero_new/BlogPosts.tsx) shows the same
      // pinned posts. Global data ships with every page, so it carries only
      // those few, trimmed to what a card needs, never the whole index.
      const formatLabel = Object.fromEntries(index.formats.map((f) => [f.id, f.label]));
      actions.setGlobalData({
        pinned: index.posts
          .filter((p) => p.pinned != null)
          .sort((a, b) => a.pinned - b.pinned)
          .map((p) => ({
            title: p.title,
            href: p.href,
            date: p.date,
            format: formatLabel[p.format],
            cover: p.cover,
            image: p.image,
          })),
      });

      const addRoute = (route) => {
        const isListPage =
          route.component === options.blogListComponent && route.props?.metadata?.page != null;
        if (!isListPage) return actions.addRoute(route);
        // The page renders from the index, so the per-post preview modules
        // (`items`) the stock route would load are dropped.
        const { items, ...modules } = route.modules || {};
        return actions.addRoute({ ...route, modules: { ...modules, index: indexPath } });
      };

      return instance.contentLoaded({ ...params, actions: { ...actions, addRoute } });
    },
  };
}

module.exports = { ...blogPluginExports, default: blogPluginExtended };

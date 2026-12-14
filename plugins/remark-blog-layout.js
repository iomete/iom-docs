/**
 * Remark plugin that splits a blog post into the two parts the post page
 * lays out differently (see src/theme/BlogArticlePage):
 *
 *   - the prose, wrapped in <div className="blog-prose markdown">. It sits in
 *     the reading column, next to the "On this page" rail;
 *   - the tail: the end-of-post trial banner and the FAQ section. They stay
 *     top-level, after the prose, and span the full page width.
 *
 * The page cannot make that split itself: an MDX post renders as one flat
 * run of blocks, and a sticky rail needs a box that ends where the prose
 * ends. So the split is made here, in the tree.
 *
 * The FAQ always moves to the tail, wherever the author put it. Posts that
 * close with a note, a "Sources" list or an appendix after the FAQ keep that
 * text in the prose, and the FAQ follows it.
 *
 * Many posts put their own "## FAQ" heading right above the FAQ. Left in the
 * prose it would head an empty section, with a table-of-contents entry that
 * leads nowhere. The FAQ section draws its own title, so that heading is
 * dropped and its id handed to the section (`anchorId`): the entry and any
 * link to the anchor then land on the questions.
 *
 * Runs in `remarkPlugins`, after the default plugins, so the content title,
 * heading ids and the table of contents are already worked out, and after
 * remark-blog-cta and remark-trial-banner have placed their blocks.
 */

const path = require("path");

const BLOG_DIR = `${path.sep}blog${path.sep}`;
// Imports, exports and frontmatter must stay at the root of the tree.
const ROOT_ONLY = new Set(["mdxjsEsm", "yaml", "toml"]);

function isBlogPost(file) {
  const filePath = file && (file.path || file.history?.[0]);
  if (!filePath) return false;
  return filePath.includes(BLOG_DIR) && !filePath.includes("glossary");
}

function isElement(node, name) {
  return node && node.type === "mdxJsxFlowElement" && node.name === name;
}

// Takes the id of the author's FAQ heading, unless the post set one by hand.
function giveAnchor(faq, heading) {
  const id = heading.data?.hProperties?.id ?? heading.data?.id;
  if (!id || faq.attributes.some((a) => a.name === "anchorId")) return;
  faq.attributes.push({ type: "mdxJsxAttribute", name: "anchorId", value: String(id) });
}

function proseNode(children) {
  return {
    type: "mdxJsxFlowElement",
    name: "div",
    attributes: [
      // `markdown` keeps the theme's prose styles and the image zoom
      // (`.markdown img`) working inside the wrapper.
      { type: "mdxJsxAttribute", name: "className", value: "blog-prose markdown" },
    ],
    children,
  };
}

module.exports = function remarkBlogLayout() {
  return (tree, file) => {
    if (!isBlogPost(file)) return;
    if (!Array.isArray(tree.children)) return;

    const content = tree.children.filter((n) => !ROOT_ONLY.has(n.type));

    // The trial banner belongs to the tail only where remark-trial-banner
    // put it: right above the FAQ, or as the last block. One an author placed
    // mid-post stays where it is.
    const isEndBanner = (node) => {
      if (!isElement(node, "TrialBanner")) return false;
      const next = content[content.indexOf(node) + 1];
      return !next || isElement(next, "FAQSection");
    };

    const root = [];
    const prose = [];
    const banners = [];
    const faqs = [];

    for (const node of tree.children) {
      if (ROOT_ONLY.has(node.type)) root.push(node);
      else if (isElement(node, "FAQSection")) {
        // Still the last prose block, so nothing but the banner sat between
        // this heading and the FAQ: it is the FAQ's own heading.
        if (prose.at(-1)?.type === "heading") giveAnchor(node, prose.pop());
        faqs.push(node);
      } else if (isEndBanner(node)) banners.push(node);
      else if (node.type === "thematicBreak" && prose.at(-1)?.type === "thematicBreak") {
        // Lifting the FAQ out can leave the rules above and below it
        // back to back. Keep one.
        continue;
      } else prose.push(node);
    }

    // A rule that now ends the prose would double the tail's own divider.
    while (prose.at(-1)?.type === "thematicBreak") prose.pop();

    tree.children = [...root, proseNode(prose), ...banners, ...faqs];
  };
};

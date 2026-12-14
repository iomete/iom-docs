/**
 * Blog taxonomy: the only place topics, formats, series and cover options are
 * defined. plugins/blog-plugin.js reads this file at build time, validates
 * every post's frontmatter against it and fails the build on an unknown value.
 *
 * Authoring rules live in internal_docs/blog-authoring.md.
 */

// One per post (`topic:`). Shown as the chip on a card and as the filter chips.
const topics = [
  { id: "iceberg", label: "Iceberg" },
  { id: "sovereignty", label: "Data sovereignty" },
  { id: "security", label: "Security" },
  { id: "kubernetes", label: "Kubernetes" },
  { id: "engine", label: "Query engine" },
  { id: "architecture", label: "Architecture" },
  { id: "ai", label: "AI" },
  { id: "migration", label: "Migration" },
  // Has no filter chip (as in the design); reachable through the format
  // dropdown ("Company news") and search.
  { id: "company", label: "Company", chip: false },
];

// One per post (`format:`). Shown in the format dropdown and on pinned posts.
const formats = [
  { id: "deep-dive", label: "Deep dive" },
  { id: "guide", label: "Guide" },
  { id: "benchmark", label: "Benchmark" },
  { id: "reference", label: "Reference architecture" },
  { id: "engineering", label: "Engineering" },
  { id: "explainer", label: "Explainer" },
  { id: "company", label: "Company news" },
];

// Optional (`series:`). Posts are ordered by `series_order`, then oldest first.
// `color` is one of the brand families: lake, racing, stone, apricot, reef, geode.
const series = [
  {
    id: "iceberg-maintenance",
    title: "Iceberg table maintenance",
    subtitle: "From table debt to automated maintenance",
    color: "lake",
  },
  {
    id: "data-sovereignty",
    title: "Data sovereignty and compliance",
    subtitle: "Definitions, residency and the CLOUD Act",
    color: "racing",
  },
  {
    id: "kubernetes-native",
    title: "Kubernetes-native data engineering",
    subtitle: "Why data teams move to Kubernetes, and how",
    color: "stone",
  },
];

// `cover.theme` and `cover.size` values. Sizes are the headline size as a
// share of the cover width; pick the largest one the headline fits in.
const coverThemes = ["white", "stone", "lake", "apricot", "racing", "reef", "geode", "dark"];
const coverSizes = ["xl", "lg", "md", "sm", "xs"];

// Posts shown in the "Pinned by the team" carousel (`pinned: 1` … `pinned: 3`).
const pinnedSlots = 3;

module.exports = { topics, formats, series, coverThemes, coverSizes, pinnedSlots };

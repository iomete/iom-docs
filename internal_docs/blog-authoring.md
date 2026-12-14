# Blog Authoring Guide

How to write an IOMETE blog post that the blog index can list, filter and draw a cover for. Written for people and for AI assistants. The allowed values below are enforced: `plugins/blog-plugin.js` checks every post against `blog/taxonomy.js` and fails the build on a missing or unknown value.

## File

- Location: `blog/YYYY-MM-DD-short-slug.md`. The date in the file name is the publish date unless `date` overrides it.
- One post per file. Images go in `static/img/blog/YYYY-MM-DD-short-slug/`.
- MDX v3 rules from `AGENTS.md` apply: `{/* */}` comments, `<Img>` for images, no bare `{name}` in prose.

## Frontmatter

```yaml
---
title: "Comet in IOMETE 4.0: Same SQL, 42% Less Time"
description: "Apache DataFusion Comet in IOMETE 4.0 accelerates Spark SQL natively. TPC-DS results, memory setup, and when to leave the switch off."
slug: apache-datafusion-comet-spark-acceleration
authors: rovshan
topic: engine
format: benchmark
cover:
  theme: white
  big: "42%"
  size: xl
  caption: Less time. Same SQL.
  figure:
    bars:
      - { label: Spark, value: 100 }
      - { label: Spark + Comet, value: 58, highlight: true }
keywords: [Apache DataFusion Comet, Spark acceleration]
hide_table_of_contents: false
last_update:
  date: 2026-09-07
  author: Rovshan Baghirov
---
```

| Field | Required | Notes |
| -- | -- | -- |
| `title` | yes | The post headline. Shown on the card and the post page. |
| `description` | yes | One or two sentences, about 120 to 160 characters. Used as the card excerpt, the search text, the meta description and the standfirst under the title on the post page. State what the reader gets; do not repeat the title. |
| `slug` | yes | Lowercase, hyphenated, no date. The post serves at `/resources/blog/<slug>`. Never change the slug of a published post. |
| `authors` | yes | A key from `blog/authors.yml`, or a list of keys. Add the author there first if they are new. |
| `topic` | yes | Exactly one topic id from the table below. |
| `format` | yes | Exactly one format id from the table below. |
| `cover` | yes | The cover drawn on cards. See [Cover](#cover). |
| `last_update` | yes | `date` (YYYY-MM-DD) and `author` (full name). Update both when you revise a post. |
| `series` | no | A series id from the table below, when the post belongs to one. |
| `series_order` | no | A whole number. Lower comes first in the series. Posts without one follow, oldest first. |
| `pinned` | no | `1` to `3`: the slot in the "Pinned by the team" carousel on the blog index. The same three fill "From the Blog" on the docs home page. Only the blog owners set this. Each slot holds one post, so move the old one out first. |
| `hide_table_of_contents` | no | `true` removes the "On this page" rail beside the post. Leave it `false` unless the post has no real sections. |
| `keywords` | no | A short list for the meta keywords tag. |
| `title_meta` | no | An exact `<title>` when it must differ from `title`. |
| `image` | no | Social share image (path under `static/`). Without it the default blog image is used. |
| `tags2` | no | Legacy. It only steers which in-article CTA a post gets (`src/components/BlogCTA/variants.js`). Leave it off new posts unless you need that. |
| `coverImage` | no | Legacy PNG cover. Use `cover` instead. |

End the intro with `{/* truncate */}` on its own line, after the first two or three paragraphs.

## Topics

Pick the subject the post is mainly about. The topic is the chip on the card and the filter row on the index.

| `topic` | Label | Use it for |
| -- | -- | -- |
| `iceberg` | Iceberg | Apache Iceberg tables: format internals, maintenance, catalogs, compatibility |
| `sovereignty` | Data sovereignty | Jurisdiction, residency, air-gapped and regulated deployments, DORA, the EU AI Act, the CLOUD Act |
| `security` | Security | Access control, encryption, masking, secrets, SSO, LDAP, tokens |
| `kubernetes` | Kubernetes | Running data workloads on Kubernetes: deployment, tuning, networking |
| `engine` | Query engine | Spark, Comet, SQL, query performance, federation, Arrow |
| `architecture` | Architecture | Lakehouse and platform design, reference architectures, storage, deployment models, cost |
| `ai` | AI | ML and AI on the lakehouse, AI-ready data, AI in how IOMETE works |
| `migration` | Migration | Moving from another platform, and comparisons with alternatives (Snowflake, Databricks, Cloudera, Dremio, Oracle) |
| `company` | Company | IOMETE news, releases, certifications, and how the company works |

## Formats

Pick how the post is written. The format is the dropdown on the index and the default kicker on the cover.

| `format` | Label | Use it for |
| -- | -- | -- |
| `deep-dive` | Deep dive | A thorough look at how one thing works, with internals and trade-offs |
| `guide` | Guide | Steps the reader follows to get something done, including runbooks, tutorials and checklists |
| `benchmark` | Benchmark | Measured results, with the method and the numbers |
| `reference` | Reference architecture | A complete design for a named situation: components, zones, controls |
| `engineering` | Engineering | How the IOMETE team built or rebuilt something, and why |
| `explainer` | Explainer | What a concept is and why it matters, for a reader new to it |
| `company` | Company news | Announcements: releases, recognition, certifications, pricing |

## Series

A series groups related posts on the index, with a "View all" link. Use one only when the post was written as part of that set.

| `series` | Title |
| -- | -- |
| `iceberg-maintenance` | Iceberg table maintenance |
| `data-sovereignty` | Data sovereignty and compliance |
| `kubernetes-native` | Kubernetes-native data engineering |

To start a new series, add it to `series` in `blog/taxonomy.js` (id, title, subtitle, colour family) and add a row here. A series needs at least three posts to be worth a card.

## Cover

Covers are drawn from text, not from an image file. That keeps them sharp at any size and consistent across the blog. Describe the cover in frontmatter and the `BlogCover` component (`src/components/BlogCover`) renders it. Do not generate, download or commit a cover image.

```yaml
cover:
  theme: lake                 # colour family
  kicker: Migration guide     # optional; defaults to the format label
  big: "Dremio → IOMETE"      # the headline on the cover
  size: lg                    # optional; defaults to lg
  caption: What changes. How to move.
```

### Writing the Text

- `big` is a poster line, not the title. Use two to four words that name the subject: `Air-gapped.`, `Orphan file cleanup`, `Lakehouse for banks`. A single number works when the post is about one result: `42%`.
- `caption` adds the angle in two to five words: `Rebuilt from scratch`, `At query time`, `For data teams`. It must not repeat `big`.
- `kicker` defaults to the format label (`Deep dive`, `Guide`). Set it only when a more specific label helps: `Migration guide`, `Blueprint`.
- Sentence case. No emoji. Quote any value that contains `:`, `%`, `&`, `→` or starts with a symbol.
- Every claim on a cover must be true and stated in the post. Do not put a number on a cover that the post does not support.

### Choosing the Size

`size` sets how large `big` is drawn. Pick the largest one the text fits in.

| `size` | Use when `big` is |
| -- | -- |
| `xl` | A number or a token of up to 6 characters (`42%`, `SOC 2`) |
| `lg` | Up to about 22 characters (the default) |
| `md` | 23 to 30 characters |
| `sm` | 31 to 45 characters |
| `xs` | Any cover with a `figure`, or text longer than 45 characters |

Keep `big` under about 45 characters. With a `figure`, keep it under about 24.

### Choosing the Theme

`theme` is one of `white`, `stone`, `lake`, `apricot`, `racing`, `reef`, `geode`, `dark`. Themes do not carry meaning, so choose for variety:

- Look at the three or four most recent posts and pick a theme none of them uses.
- Use `dark` sparingly, for about one post in eight. It suits announcements and engineering stories.
- Use `white` for a cover with a `bars` or `code` figure, and `stone` for one with an `image` figure.

### Adding a Figure

A figure is optional. It fills the right half of the cover. Use one only when it shows the point of the post. Most covers have none. A cover takes one kind of figure.

```yaml
# A two or three bar comparison. `value` is a percentage of the full width.
figure:
  bars:
    - { label: Spark, value: 100 }
    - { label: Spark + Comet, value: 58, highlight: true }
```

```yaml
# Up to four short lines of code. Lines starting with --, # or // are dimmed.
figure:
  code:
    - "SELECT patient_id, ssn"
    - "FROM   clinic.patients;"
    - ""
    - "-- 10482   ***-**-****"
```

```yaml
# A brand diagram, as an SVG under static/img/blog/covers/.
figure:
  image: img/blog/covers/air-gapped.svg
```

- `bars`: values must come from the post. Mark the IOMETE or "after" bar with `highlight: true`.
- `code`: keep each line under 26 characters, and make it real, runnable syntax.
- `image`: use only an SVG supplied by the design team. Do not create one, and do not use a third-party logo.

### Checking the Cover

Run `yarn start`, open `http://localhost:3000/resources/blog`, and look at the card in grid view at desktop and phone width. The headline must not touch the kicker or run off the cover. If it does, step `size` down or shorten `big`.

## Writing the Post

- Audience: data engineers, platform engineers and architects who run or evaluate a self-hosted lakehouse. Assume they know SQL, Spark and Kubernetes basics.
- Lead with the point. The first paragraph says what the post shows and who it is for.
- Second person, active voice, present tense. Short sentences. Title Case headings, as in the docs.
- Be specific: versions, numbers, commands, configuration. Say how a number was measured. Mark anything not yet released as planned.
- Name other products plainly and fairly. No superlatives, no invented quotes, no invented customers or statistics.
- Link to the docs and to other posts by site path, as existing posts do: `/resources/reference/iceberg-tables/iceberg-procedures`, `/resources/blog/control-plane-vs-data-plane`. The build rejects a broken link; fix it, never silence it.
- Do not add a closing call to action. `plugins/remark-blog-cta.js` and `plugins/remark-trial-banner.js` insert those.
- An FAQ uses `FAQSection` from `@site/src/components/FAQSection`, once per post. See [FAQ](#faq).

## FAQ

```mdx
import FAQSection from '@site/src/components/FAQSection';

<FAQSection faqs={[
  {
    question: "Does IOMETE need a connection to a vendor cloud?",
    answer: "No. IOMETE deploys as a Helm chart into your own Kubernetes cluster, and all platform services run there.",
    answerContent: (<><p>No. IOMETE deploys as a Helm chart into your own Kubernetes cluster, and all platform services run there.</p></>)
  },
]} />
```

- `question` and `answer` are plain text. They go into the page's `FAQPage` structured data (schema.org JSON-LD), which the component writes for you. Do not add your own.
- `answerContent` is optional JSX shown on the page instead of `answer`, for an answer that needs paragraphs, a link or a list. Keep it saying the same thing as `answer`: search engines expect the structured data to match what the reader sees.
- Write the whole question and an answer that stands on its own, without "as mentioned above".
- Use one `FAQSection` per post. A page takes a single `FAQPage` block.
- Do not write a heading above it: the section draws its own title. A heading placed directly above (`## FAQ`) is replaced by that title, and its anchor and table-of-contents entry point at the section.
- Place it anywhere after the body. The post page always renders it last, full width, after the trial banner, and keeps any closing note or sources list with the article above it.

## Before Opening a Pull Request

1. `topic`, `format` and `cover` are set, and `series` if it applies.
2. `yarn build > /tmp/build.log 2>&1` passes with no `[WARNING]` lines.
3. The card looks right on the blog index in both themes, and the filters for its topic and format find it.
4. Images are compressed and cropped as `AGENTS.md` describes.

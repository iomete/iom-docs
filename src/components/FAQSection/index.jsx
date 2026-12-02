import React, { useId, useState } from "react";
import Head from "@docusaurus/Head";
import Heading from "@theme/Heading";
import { DEMO_PATH } from "../DemoCta/paths";
import "./style.scss";

// Plain text of a rendered answer, for entries that give `answerContent`
// without a plain `answer`.
function textOf(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (React.isValidElement(node)) return textOf(node.props.children);
  return "";
}

/**
 * schema.org FAQPage for the section: one Question per entry, each with the
 * full question as `name` and its answer as `acceptedAnswer.text`. Every
 * answer in the markup is also on the page (a closed panel is collapsed, not
 * removed), which rich results require.
 */
function faqSchema(faqs) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer || textOf(faq.answerContent).replace(/\s+/g, " ").trim(),
      },
    })),
  };
}

// `<` is escaped so no answer text can close the script element early.
function toJsonLd(data) {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function Mark() {
  return (
    <svg className="faq-section__mark" viewBox="0 0 8.5 8.5" aria-hidden="true">
      <path d="M.32,8.5h5.55c.15,0,.29-.08.37-.21l2.21-3.83c.08-.13.08-.29,0-.43L6.23.21c-.08-.13-.22-.21-.37-.21H.32c-.18,0-.32.14-.32.32v7.86c0,.18.14.32.32.32Z" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg className="faq-item__chevron" width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
      <path
        fill="currentColor"
        d="M4.63843 9.11184L10.5968 15.0702C10.7068 15.1802 10.8534 15.2352 11.0001 15.2352C11.1468 15.2352 11.2934 15.1802 11.4034 15.0702L17.3618 9.11184L16.5551 8.30518L11.0001 13.8602L5.44509 8.30518L4.63843 9.11184Z"
      />
    </svg>
  );
}

function FaqItem({ number, question, defaultOpen, children }) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  return (
    <div className={`faq-item${open ? " faq-item--open" : ""}`}>
      <h3 className="faq-item__heading">
        <button
          type="button"
          className="faq-item__button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="faq-item__number" aria-hidden="true">
            {number}
          </span>
          <span className="faq-item__question">{question}</span>
          <Chevron />
        </button>
      </h3>
      {/* Always rendered: a closed panel is collapsed by the stylesheet, not
          removed, so every answer is in the HTML that search engines read. */}
      <div id={panelId} className="faq-item__panel">
        <div className="faq-item__clip">
          <div className="faq-item__answer">{children}</div>
        </div>
      </div>
    </div>
  );
}

/**
 * FAQ accordion with FAQPage structured data. Takes
 * `faqs={[{ question, answer, answerContent? }]}`: `answer` is the plain text
 * used in the structured data, `answerContent` optional JSX shown instead of
 * it on the page.
 *
 * `anchorId` makes the title a linkable heading with that id. On blog posts
 * plugins/remark-blog-layout.js sets it from the "## FAQ" heading the author
 * wrote above the section, which the title replaces.
 *
 * Two columns when the section has the room (the full-width tail of a blog
 * post), stacked when it does not (a docs page, a phone).
 */
const FAQSection = ({ faqs, anchorId }) => {
  const generatedId = useId();
  const titleId = anchorId || generatedId;

  if (!faqs?.length) return null;

  return (
    <>
      <Head>
        <script type="application/ld+json">{toJsonLd(faqSchema(faqs))}</script>
      </Head>
      <section className="faq-section" aria-labelledby={titleId}>
        <div className="faq-section__layout">
          <div className="faq-section__intro">
            <div className="faq-section__heading">
              <p className="faq-section__eyebrow">
                <Mark />
                FAQ
              </p>
              {/* The theme heading registers the anchor with the build's
                  broken-link check; a bare id on an h2 would not. */}
              {anchorId ? (
                <Heading as="h2" className="faq-section__title" id={anchorId}>
                  Frequently asked questions
                </Heading>
              ) : (
                <h2 className="faq-section__title" id={titleId}>
                  Frequently asked questions
                </h2>
              )}
            </div>
            <p className="faq-section__more">
              Question not covered here? <a href={`${DEMO_PATH}?ref=faq&cta=faq-contact`}>Talk to a data architect</a>
            </p>
          </div>
          <div className="faq-section__list">
            {faqs.map((faq, index) => (
              <FaqItem
                key={index}
                number={String(index + 1).padStart(2, "0")}
                question={faq.question}
                defaultOpen={index === 0}
              >
                {faq.answerContent || <p>{faq.answer}</p>}
              </FaqItem>
            ))}
          </div>
        </div>
      </section>
    </>
  );
};

export default FAQSection;

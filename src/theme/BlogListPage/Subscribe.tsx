import React, { useState } from "react";
import clsx from "clsx";
import useBaseUrl from "@docusaurus/useBaseUrl";
import { MAILERLITE_FORMS, useMailerLite } from "@site/src/components/Mailer/useMailerLite";
import Mark from "./Mark";
import styles from "./styles.module.scss";

/** Email signup for new posts, backed by the MailerLite "Blog Subscription" form. */
export default function Subscribe() {
  const [email, setEmail] = useState("");
  const { status, subscribe } = useMailerLite(MAILERLITE_FORMS.blog);
  const feedUrl = useBaseUrl("/blog/rss.xml");

  return (
    <section id="subscribe" className={styles.Subscribe} aria-label="Subscribe">
      <div className={styles.Wrap}>
        <div className={styles.SubscribeCard}>
          <div>
            <p className={styles.Eyebrow}>
              <Mark className={styles.MarkInk} />
              Subscribe
            </p>
            <h2 className={styles.SubscribeTitle}>
              Get new posts by email.
              <br />
              Engineering notes from the IOMETE team.
            </h2>
          </div>
          <div className={styles.SubscribeRow}>
            <p className={styles.SubscribeText}>
              Architecture, Apache Iceberg, Kubernetes and data sovereignty. Prefer a reader?{" "}
              <a href={feedUrl}>Use the RSS feed</a>.
            </p>
            {status === "success" ? (
              <p className={styles.SubscribeDone} role="status">
                Check your inbox to confirm your subscription.
              </p>
            ) : (
              <form
                className={styles.SubscribeForm}
                onSubmit={(event) => {
                  event.preventDefault();
                  subscribe(email);
                }}
              >
                <label className={styles.Field}>
                  <span className={styles.SrOnly}>Work email</span>
                  <input
                    className={styles.SubscribeInput}
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    placeholder="Work email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </label>
                <button
                  type="submit"
                  className={clsx(styles.Btn, styles.BtnSolid, styles.BtnLg)}
                  disabled={status === "loading"}
                >
                  {status === "loading" ? "Subscribing…" : "Subscribe"}
                </button>
                {status === "error" && (
                  <p className={styles.SubscribeError} role="alert">
                    That did not go through. Check the address and try again.
                  </p>
                )}
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

import React, { useEffect, useRef } from "react";

import styles from "./styles.module.scss";
import { MAILERLITE_FORMS, useMailerLite } from "./useMailerLite";

const Mailer = () => {
  const { status, subscribe: send } = useMailerLite(MAILERLITE_FORMS.releaseNotes);
  const isSuccess = status === "success";
  const loading = status === "loading";

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isSuccess && inputRef.current) inputRef.current.value = "";
  }, [isSuccess]);

  const subscribe = () => {
    if (!inputRef.current) return;
    send(inputRef.current.value);
  };

  return (
    <div className={`card ${styles.Parent}`}>
      <h4 className={styles.H4}>
        Sign Up for Product Updates and Release Notes
      </h4>
      <p className={styles.P}>
        You'll receive notifications about new features, improvements, and
        important updates.
      </p>
      <form
        action="#"
        onSubmit={(event) => {
          event.preventDefault();
          subscribe();
        }}
      >
        <div className={styles.FormContent}>
          <input
            className={styles.Input}
            ref={inputRef}
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Your email"
          />
          <button
            type="submit"
            className={`button button--primary ${styles.Button}`}
          >
            {loading ? "Subscribing..." : "Subscribe"}
          </button>
        </div>
      </form>

      {!isSuccess && <p className={styles.NoSpam}>Unsubscribe at any time.</p>}

      {isSuccess && <p className={styles.Thanks}>Thanks for subscribing.</p>}
    </div>
  );
};

export default Mailer;

import { useCallback, useState } from "react";
import axios from "axios";

const ACCOUNT_ID = "1088246";

// MailerLite embedded forms (dashboard.mailerlite.com/forms). Each form feeds
// one subscriber group.
export const MAILERLITE_FORMS = {
  /** "Release Notes Subscription" -> group "On-Prem Release Group" */
  releaseNotes: "131631455744821036",
  /** "Blog Subscription" -> group "Blog Subscribers" (double opt-in) */
  blog: "205699333048240039",
} as const;

export type SubscribeStatus = "idle" | "loading" | "success" | "error";

/**
 * Subscribes an email through a MailerLite embedded form's public endpoint,
 * the same call MailerLite's own embed script makes. No API key is involved.
 */
export function useMailerLite(formId: string) {
  const [status, setStatus] = useState<SubscribeStatus>("idle");

  const subscribe = useCallback(
    async (email: string) => {
      setStatus("loading");
      try {
        const response = await axios.get(
          `https://assets.mailerlite.com/jsonp/${ACCOUNT_ID}/forms/${formId}/subscribe`,
          { params: { "fields[email]": email } }
        );
        setStatus(response.data?.success ? "success" : "error");
      } catch {
        setStatus("error");
      }
    },
    [formId]
  );

  return { status, subscribe };
}

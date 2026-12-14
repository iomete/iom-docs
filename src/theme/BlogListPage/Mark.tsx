import React from "react";

/** The IOMETE tag mark that leads every eyebrow label. */
export default function Mark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 8.5 8.5" width="10" height="10" aria-hidden="true">
      <path
        fill="currentColor"
        d="M.32,8.5h5.55c.15,0,.29-.08.37-.21l2.21-3.83c.08-.13.08-.29,0-.43L6.23.21c-.08-.13-.22-.21-.37-.21H.32c-.18,0-.32.14-.32.32v7.86c0,.18.14.32.32.32Z"
      />
    </svg>
  );
}

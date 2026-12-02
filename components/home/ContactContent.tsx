"use client";

import { useEffect, useRef, useState } from "react";

const SOCIAL_LINKS = [
  {
    label: "Medium",
    href: "https://medium.com/@kareninaaas",
    path: "M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z",
  },
  {
    label: "Behance",
    href: "https://www.behance.net/kareninasp",
    fillRule: "evenodd" as const,
    path: "M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM5.6 8.1h3.6c1.55 0 2.45.68 2.45 1.95 0 .82-.42 1.42-1.12 1.72.92.3 1.42 1.02 1.42 1.98 0 1.4-1.08 2.15-2.8 2.15H5.6V8.1zm1.65 1.3v1.95h1.85c.68 0 1.08-.32 1.08-.97 0-.65-.4-.98-1.08-.98H7.25zm0 3.15v2.05h2.05c.72 0 1.15-.35 1.15-1.02 0-.68-.43-1.03-1.15-1.03H7.25zm6.6-4.5h3.2v.95h-3.2v-.95zm1.6 1.8c1.78 0 2.92 1.18 2.92 3.1 0 .14 0 .28-.02.4h-4.2c.08.88.62 1.42 1.45 1.42.6 0 1.02-.26 1.24-.7h1.42c-.34 1.18-1.35 1.88-2.72 1.88-1.85 0-3.04-1.22-3.04-3.05 0-1.82 1.22-3.05 2.95-3.05zm-1.3 2.4h2.6c-.08-.72-.56-1.2-1.28-1.2-.74 0-1.22.46-1.32 1.2z",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/karenina-santikaputri/",
    path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
  },
];

export default function ContactContent() {
  const mailRef = useRef<HTMLSpanElement>(null);
  const copyResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [copyNote, setCopyNote] = useState("");

  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current) clearTimeout(copyResetTimerRef.current);
    };
  }, []);

  const handleCopy = () => {
    if (!mailRef.current) return;
    const text = mailRef.current.textContent?.trim() || "";
    const done = () => {
      setCopyNote("Copied.");
      if (copyResetTimerRef.current) clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = setTimeout(() => setCopyNote(""), 2500);
    };
    const fallback = () => {
      if (!mailRef.current) return;
      const r = document.createRange();
      r.selectNodeContents(mailRef.current);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
      setCopyNote("Address selected. Press Ctrl or Cmd + C.");
    };

    try {
      navigator.clipboard.writeText(text).then(done, fallback);
    } catch {
      fallback();
    }
  };

  return (
    <div className="inner">
      <span className="eyebrow">Contact</span>
      <h2>Got a project in mind?</h2>
      <p className="lede">Let me know what you are making and when it has to exist.</p>
      <button
        type="button"
        className="mail"
        id="mail"
        aria-label="Copy email address kareninaaas@gmail.com"
        onClick={(e) => {
          e.stopPropagation();
          handleCopy();
        }}
      >
        <span className="mail-text" ref={mailRef}>
          kareninaaas@gmail.com
        </span>
        <span className="mail-copy-icon" aria-hidden="true">
          {copyNote === "Copied." ? (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
            </svg>
          )}
        </span>
      </button>
      <p
        id="copyNote"
        aria-live="polite"
        style={{
          font: "400 11px/1.4 var(--f-mono)",
          minHeight: "1.4em",
        }}
      >
        {copyNote}
      </p>
      <div className="contact-socials">
        {SOCIAL_LINKS.map(({ label, href, path, fillRule }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            className="contact-social-link"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              width="22"
              height="22"
              aria-hidden="true"
            >
              <path d={path} fillRule={fillRule} />
            </svg>
            <span>{label}</span>
          </a>
        ))}
      </div>
    </div>
  );
}

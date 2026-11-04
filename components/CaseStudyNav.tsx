"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { CaseStudySection } from "@/types/case-study";

interface CaseStudyNavProps {
  sections: Array<CaseStudySection | { id: string; title: string; indicator?: string }>;
}

export default function CaseStudyNav({ sections = [] }: CaseStudyNavProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Close when pressing Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleItemClick = (e: React.MouseEvent<HTMLAnchorElement>, targetId: string) => {
    e.preventDefault();
    setIsOpen(false);
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <header className="case-header">
        <Link href="/" className="case-back-link">
          [back]
        </Link>

        {/* Hamburger / Menu toggle for Table of Contents: [ ☰ index ] */}
        <button
          type="button"
          className="case-toc-toggle"
          aria-label={isOpen ? "Close table of contents" : "Open table of contents"}
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className="case-toc-bracket">[</span>
          <span className="case-toc-toggle-icon">
            <span className={`case-toc-bar ${isOpen ? "open" : ""}`} />
            <span className={`case-toc-bar ${isOpen ? "open" : ""}`} />
            <span className={`case-toc-bar ${isOpen ? "open" : ""}`} />
          </span>
          <span className="case-toc-toggle-label">
            {isOpen ? "close" : "index"}
          </span>
          <span className="case-toc-bracket">]</span>
        </button>
      </header>

      {/* Floating Dropdown Drawer for TOC */}
      <div
        className={`case-toc-drawer ${isOpen ? "is-open" : ""}`}
        aria-hidden={!isOpen}
      >
        <div className="case-toc-drawer-inner">
          <span className="case-toc-drawer-label">Table of Contents</span>
          <nav className="case-toc-drawer-nav" aria-label="Sections navigation">
            {sections.map((sec, idx) => (
              <a
                key={sec.id || idx}
                href={`#${sec.id}`}
                className="case-toc-drawer-item"
                onClick={(e) => handleItemClick(e, sec.id)}
              >
                <span className="case-toc-drawer-indicator">
                  {"indicator" in sec && sec.indicator ? sec.indicator : String(idx + 1).padStart(2, "0")}
                </span>
                <span className="case-toc-drawer-title">{sec.title}</span>
              </a>
            ))}
          </nav>
        </div>
      </div>

      {/* Backdrop overlay */}
      {isOpen && (
        <div
          className="case-toc-backdrop"
          onClick={() => setIsOpen(false)}
          aria-hidden="true"
        />
      )}
    </>
  );
}

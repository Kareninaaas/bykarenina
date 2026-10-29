"use client";

import { useState, useEffect } from "react";

export default function Navbar({ onNavigate }) {
  const [isOpen, setIsOpen] = useState(false);

  // Close mobile drawer on escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleLinkClick = (target) => {
    setIsOpen(false);
    if (onNavigate) {
      onNavigate(target);
    }
  };

  return (
    <>
      <header className="site-header" role="banner">
        {/* Left: Brand / Logo */}
        <a
          href="#cover"
          className="nav-brand"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick("cover");
          }}
        >
          Felix Weiss
        </a>

        {/* Desktop Split-Layout (> 768px) */}
        <div className="nav-desktop-split">
          {/* Center-Left: Grouped Navigation Links */}
          <nav aria-label="Main Navigation">
            <ul className="nav-links-center">
              <li>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => handleLinkClick("work")}
                >
                  Work
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => handleLinkClick("archive")}
                >
                  Archive
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => handleLinkClick("about")}
                >
                  About
                </button>
              </li>
            </ul>
          </nav>

          {/* Right: Pushed Action Link */}
          <div className="nav-action-right">
            <button
              type="button"
              className="nav-link"
              onClick={() => handleLinkClick("contact")}
            >
              Contact
            </button>
          </div>
        </div>

        {/* Mobile View (<= 768px): Minimalist Hamburger Toggle */}
        <button
          type="button"
          className="nav-mobile-toggle"
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className="hamburger-icon" aria-hidden="true">
            <span className="hamburger-line" />
            <span className="hamburger-line" />
            <span className="hamburger-line" />
          </span>
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      <div
        id="mobile-nav-drawer"
        className={`mobile-drawer ${isOpen ? "open" : ""}`}
        aria-hidden={!isOpen}
      >
        <nav aria-label="Mobile Navigation">
          <ul className="mobile-nav-list">
            <li>
              <button
                type="button"
                className="mobile-nav-link"
                onClick={() => handleLinkClick("work")}
              >
                Work
              </button>
            </li>
            <li>
              <button
                type="button"
                className="mobile-nav-link"
                onClick={() => handleLinkClick("archive")}
              >
                Archive
              </button>
            </li>
            <li>
              <button
                type="button"
                className="mobile-nav-link"
                onClick={() => handleLinkClick("about")}
              >
                About
              </button>
            </li>
            <li>
              <button
                type="button"
                className="mobile-nav-link"
                onClick={() => handleLinkClick("contact")}
              >
                Contact
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </>
  );
}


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
      document.body.classList.add("no-scroll");
    } else {
      document.body.classList.remove("no-scroll");
    }
    return () => {
      document.body.classList.remove("no-scroll");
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
          className="brand-logo"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick("cover");
          }}
        >
          Karenina
        </a>

        {/* Desktop View (> 768px): Split Layout */}
        <div className="nav-desktop-split">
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
                  className="nav-link is-disabled"
                  disabled
                  aria-disabled="true"
                  title="Coming soon"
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

        {/* Mobile View (<= 768px): Minimalist [+] / [-] Toggle */}
        <button
          type="button"
          className="menu-toggle"
          aria-label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
          aria-controls="mobile-nav-drawer"
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className="toggle-text">{isOpen ? "[-]" : "[+]"}</span>
        </button>
      </header>

      {/* Mobile Menu Dropdown Bar */}
      <div
        id="mobile-nav-drawer"
        className={`mobile-menu-container ${isOpen ? "is-open" : ""}`}
        aria-hidden={!isOpen}
      >
        <nav aria-label="Mobile Navigation" className="mobile-menu-inner">
          {/* Left Side: Work, Archive, About with comma separation */}
          <div className="mobile-menu-left">
            <button
              type="button"
              className="mobile-menu-item"
              onClick={() => handleLinkClick("work")}
            >
              Work
            </button>
            <span className="mobile-menu-sep">,</span>
            <button
              type="button"
              className="mobile-menu-item is-disabled"
              disabled
              aria-disabled="true"
              title="Coming soon"
            >
              Archive
            </button>
            <span className="mobile-menu-sep">,</span>
            <button
              type="button"
              className="mobile-menu-item"
              onClick={() => handleLinkClick("about")}
            >
              About
            </button>
          </div>

          {/* Right Side: Contact */}
          <div className="mobile-menu-right">
            <button
              type="button"
              className="mobile-menu-item"
              onClick={() => handleLinkClick("contact")}
            >
              Contact
            </button>
          </div>
        </nav>
      </div>
    </>
  );
}

"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useScroll, useSpring } from "framer-motion";

const PANEL_TITLES = [
  "01 / 08 · Cover",
  "02 / 08 · Studio",
  "03 / 08 · Kade Transit",
  "04 / 08 · Saltmarsh Press",
  "05 / 08 · Tidal Ledger",
  "06 / 08 · Fieldnotes Grotesk",
  "07 / 08 · Process",
  "08 / 08 · Contact",
];

function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

export default function Home() {
  const containerRef = useRef(null);
  const bookRef = useRef(null);
  const barRef = useRef(null);
  const angleRef = useRef(null);
  const titleRef = useRef(null);
  const mailRef = useRef(null);

  const pageRefs = useRef([]);
  const creaseRefs = useRef([]);

  const [copyNote, setCopyNote] = useState("");
  const activeIndexRef = useRef(0);

  // 700vh scroll container for smooth travel
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Spring physics: stiffness 120, damping 24
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    restDelta: 0.0001,
  });

  const handleCopy = (e) => {
    e.stopPropagation();
    if (!mailRef.current) return;
    const text = mailRef.current.textContent?.trim() || "";
    const done = () => setCopyNote("Copied.");
    const fallback = () => {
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

  const getDimensions = useCallback(() => {
    if (typeof window === "undefined") {
      return { vw: 1200, vh: 800, pw: 300, ph: 500 };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw <= 768;

    let pw = 300;
    let ph = 500;
    if (isMobile) {
      pw = Math.min(vw * 0.85, 440);
      ph = clamp(vh * 0.6, 340, 560);
    } else {
      if (vw >= 1000) pw = clamp(vw * 0.22, 270, 330);
      else if (vw >= 600) pw = 280;
      else pw = clamp(vw * 0.72, 230, 300);
      ph = clamp(vh * 0.74, 380, 560);
    }

    if (bookRef.current) {
      bookRef.current.style.setProperty("--pw", `${pw}px`);
      bookRef.current.style.setProperty("--ph", `${ph}px`);
    }

    return { vw, vh, pw, ph };
  }, []);

  const goToPanel = useCallback((index) => {
    if (!containerRef.current) return;
    const scrollHeight = containerRef.current.scrollHeight - window.innerHeight;
    const targetProgress = index === 0 ? 0 : (index - 0.5) / 7;
    window.scrollTo({
      top: clamp(targetProgress, 0, 1) * scrollHeight,
      behavior: "smooth",
    });
  }, []);

  useEffect(() => {
    const handleResize = () => {
      getDimensions();
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [getDimensions]);

  useEffect(() => {
    const unsubscribe = smoothProgress.on("change", (latest) => {
      const { vw, vh, pw, ph } = getDimensions();
      const s = clamp(latest, 0, 1);

      // Total 7 folding hinges for 8 panels
      // At s = 0: All subsequent pages (1-7) are folded behind at -180deg (or 180deg)
      // As scroll proceeds, each page sequentially unfolds from 180deg to 0deg
      // Page k unfolds in segment [(k - 1) / 7, k / 7]
      const angles = [];
      for (let k = 1; k <= 7; k++) {
        const segStart = (k - 1) / 7;
        const segEnd = k / 7;
        const pSeg = clamp((s - segStart) / (segEnd - segStart), 0, 1);
        // Angle goes from 180 (folded back) to 0 (fully unfolded flat with previous panel)
        const angle = 180 * (1 - pSeg);
        angles.push(angle);

        const pageEl = pageRefs.current[k];
        if (pageEl) {
          pageEl.style.transform = `rotateY(${angle}deg)`;
        }

        const creaseEl = creaseRefs.current[k];
        if (creaseEl) {
          // Crease occlusion shadow increases as angle approaches folded state (180deg)
          const shadowOpacity = (angle / 180) * 0.9;
          creaseEl.style.opacity = shadowOpacity.toFixed(3);
        }
      }

      // Determine active panel based on progress
      const continuousIndex = s * 7;
      const activeIdx = clamp(Math.round(continuousIndex), 0, 7);

      if (activeIdx !== activeIndexRef.current) {
        activeIndexRef.current = activeIdx;
        pageRefs.current.forEach((el, idx) => {
          if (!el) return;
          if (idx === activeIdx) {
            el.classList.add("active");
          } else {
            el.classList.remove("active");
          }
        });

        if (titleRef.current) {
          titleRef.current.textContent = PANEL_TITLES[activeIdx] || "";
        }
      }

      // Center the active panel in middle of screen
      // Root book position:
      // When s=0, page 0 is centered: bookX = vw/2 - pw/2
      // In flat unfolded state, each panel k is at x = k * pw
      // Panning the book by -(continuousIndex * pw) keeps the unfolding action centered!
      const bookX = (vw / 2) - (continuousIndex * pw + pw / 2);
      const bookY = (vh - ph) / 2;

      if (bookRef.current) {
        bookRef.current.style.transform = `translate3d(${bookX}px, ${bookY}px, 0)`;
      }

      // Update HUD
      if (barRef.current) {
        barRef.current.style.width = `${(s * 100).toFixed(1)}%`;
      }
      if (angleRef.current) {
        if (s <= 0.005) {
          angleRef.current.textContent = "Folded cover";
        } else if (s >= 0.995) {
          angleRef.current.textContent = "Fully unfolded";
        } else {
          const currentFoldAngle = angles[clamp(Math.floor(continuousIndex), 0, 6)];
          angleRef.current.textContent = `${Math.round(currentFoldAngle)}° fold`;
        }
      }
    });

    return () => unsubscribe();
  }, [smoothProgress, getDimensions]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        goToPanel(clamp(activeIndexRef.current + 1, 0, 7));
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        goToPanel(clamp(activeIndexRef.current - 1, 0, 7));
      } else if (e.key === "Home") {
        e.preventDefault();
        goToPanel(0);
      } else if (e.key === "End") {
        e.preventDefault();
        goToPanel(7);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToPanel]);

  // 8 Panels Content
  const panels = [
    {
      id: "cover",
      className: "page blue cover active",
      title: "Cover",
      content: (
        <>
          <div className="inner">
            <span className="eyebrow">Selected work · Vol. 04</span>
            <h1>Hol&shy;lin</h1>
            <p className="sub">
              An independent design studio. Eight panels, four projects, one long fold.
            </p>
            <span className="dot" />
            <span className="hint">
              <span className="d">Scroll down to unfold →</span>
              <span className="m">Scroll down to unfold</span>
            </span>
          </div>
          <div className="folio">
            <span>Cover</span>
            <span>01 / 08</span>
          </div>
        </>
      ),
    },
    {
      id: "about",
      className: "page",
      title: "Studio",
      content: (
        <>
          <div className="inner">
            <span className="eyebrow">About</span>
            <h2>Small team, long projects.</h2>
            <p className="lede">
              Three designers and one developer in a converted print shop in Rotterdam.
            </p>
            <hr className="rule" />
            <dl className="facts">
              <dt>Founded</dt>
              <dd>2019</dd>
              <dt>Team</dt>
              <dd>3 + 1</dd>
              <dt>Projects shipped</dt>
              <dd>38</dd>
            </dl>
          </div>
          <div className="folio">
            <span>Studio</span>
            <span>02 / 08</span>
          </div>
        </>
      ),
    },
    {
      id: "transit",
      className: "page tint",
      title: "Transit",
      content: (
        <>
          <div className="inner">
            <span className="eyebrow">Case 01 · Product</span>
            <h2>Kade Transit</h2>
            <p className="muted">A rail trip planner drawn as one readable line.</p>
            <div className="mock">
              <svg
                viewBox="0 0 200 230"
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label="Phone screen showing a five-stop route from Zwolle to Arnhem"
              >
                <rect
                  x="40"
                  y="4"
                  width="120"
                  height="222"
                  rx="16"
                  className="s-paper"
                  style={{ stroke: "var(--ink)", strokeWidth: 2 }}
                />
                <rect x="82" y="10" width="36" height="5" rx="2.5" className="s-ink" />
                <text x="54" y="36" className="svg-ts">
                  NEXT DEPARTURE
                </text>
                <text
                  x="54"
                  y="52"
                  className="svg-t"
                  style={{ fontSize: 13, fontWeight: 600 }}
                >
                  08:14
                </text>
                <path d="M66 74 V196" className="st-ink" style={{ strokeWidth: 3 }} />
                <path d="M66 74 V132" className="st-pink" style={{ strokeWidth: 3 }} />
                <circle cx="66" cy="74" r="6" className="s-pink" />
                <circle
                  cx="66"
                  cy="104"
                  r="4"
                  className="s-paper"
                  style={{ stroke: "var(--ink)", strokeWidth: 2 }}
                />
                <circle
                  cx="66"
                  cy="134"
                  r="4"
                  className="s-paper"
                  style={{ stroke: "var(--ink)", strokeWidth: 2 }}
                />
                <circle
                  cx="66"
                  cy="164"
                  r="4"
                  className="s-paper"
                  style={{ stroke: "var(--ink)", strokeWidth: 2 }}
                />
                <circle cx="66" cy="196" r="6" className="s-ink" />
                <text x="82" y="77" className="svg-t">
                  Zwolle
                </text>
                <text x="132" y="77" className="svg-ts">
                  08:14
                </text>
                <text x="82" y="107" className="svg-t">
                  Deventer
                </text>
                <text x="132" y="107" className="svg-ts">
                  08:32
                </text>
                <text x="82" y="137" className="svg-t">
                  Apeldoorn
                </text>
                <text x="132" y="137" className="svg-ts">
                  08:47
                </text>
                <text x="82" y="167" className="svg-t">
                  Dieren
                </text>
                <text x="132" y="167" className="svg-ts">
                  09:03
                </text>
                <text x="82" y="199" className="svg-t">
                  Arnhem
                </text>
                <text x="132" y="199" className="svg-ts">
                  09:16
                </text>
              </svg>
            </div>
            <div className="tags">
              <span>Product</span>
              <span>iOS · Android</span>
              <span>2025</span>
            </div>
          </div>
          <div className="folio">
            <span>Transit</span>
            <span>03 / 08</span>
          </div>
        </>
      ),
    },
    {
      id: "identity",
      className: "page",
      title: "Identity",
      content: (
        <>
          <div className="inner">
            <span className="eyebrow">Case 02 · Identity</span>
            <h2>Saltmarsh Press</h2>
            <p className="muted">A two-ink identity for coastal nature writing.</p>
            <div
              className="poster"
              role="img"
              aria-label="Poster with overlapping pink, blue and white circles"
            >
              <small>Spring list</small>
              <i className="c1" />
              <i className="c2" />
              <i className="c3" />
              <b>
                Salt
                <br />
                marsh
              </b>
            </div>
            <div className="tags">
              <span>Identity</span>
              <span>Print</span>
              <span>2024</span>
            </div>
          </div>
          <div className="folio">
            <span>Identity</span>
            <span>04 / 08</span>
          </div>
        </>
      ),
    },
    {
      id: "dashboard",
      className: "page tint",
      title: "Dashboard",
      content: (
        <>
          <div className="inner">
            <span className="eyebrow">Case 03 · Dashboard</span>
            <h2>Tidal Ledger</h2>
            <p className="muted">One cash number first, everything else a drill-down.</p>
            <div className="mock">
              <svg
                viewBox="0 0 240 150"
                preserveAspectRatio="xMidYMid meet"
                role="img"
                aria-label="Bar chart of quarterly net cash, rising from 42 to 120 thousand euros over eight quarters"
              >
                <line
                  x1="4"
                  y1="10"
                  x2="236"
                  y2="10"
                  className="st-rule"
                  strokeDasharray="2 3"
                />
                <line
                  x1="4"
                  y1="60"
                  x2="236"
                  y2="60"
                  className="st-rule"
                  strokeDasharray="2 3"
                />
                <line
                  x1="4"
                  y1="110"
                  x2="236"
                  y2="110"
                  className="st-ink"
                  style={{ strokeWidth: 1.2 }}
                />
                <text x="6" y="7" className="svg-ts">
                  120k
                </text>
                <rect x="4" y="75" width="20" height="35" className="s-soft" />
                <rect x="33" y="61.7" width="20" height="48.3" className="s-soft" />
                <rect x="62" y="67.5" width="20" height="42.5" className="s-soft" />
                <rect x="91" y="49.2" width="20" height="60.8" className="s-soft" />
                <rect x="120" y="52.5" width="20" height="57.5" className="s-soft" />
                <rect x="149" y="36.7" width="20" height="73.3" className="s-blue" />
                <rect x="178" y="29.2" width="20" height="80.8" className="s-blue" />
                <rect x="207" y="10" width="20" height="100" className="s-pink" />
                <text x="4" y="124" className="svg-ts">
                  Q1 ’24
                </text>
                <text x="120" y="124" className="svg-ts">
                  Q1 ’25
                </text>
                <text x="196" y="124" className="svg-ts">
                  Q4 ’25
                </text>
                <text x="4" y="144" className="svg-t">
                  Net cash, € thousands
                </text>
              </svg>
            </div>
            <div className="tags">
              <span>Data design</span>
              <span>Web app</span>
              <span>2025</span>
            </div>
          </div>
          <div className="folio">
            <span>Dashboard</span>
            <span>05 / 08</span>
          </div>
        </>
      ),
    },
    {
      id: "type",
      className: "page",
      title: "Type",
      content: (
        <>
          <div className="inner">
            <span className="eyebrow">Case 04 · Typeface</span>
            <h2>Fieldnotes Grotesk</h2>
            <p className="muted">A tight sans that holds up on wet newsprint.</p>
            <div
              className="specimen"
              role="img"
              aria-label="Specimen of the letters A and g with ascender, x-height and baseline guides"
            >
              <div className="glyph">Ag</div>
              <div className="ln" style={{ top: "14%" }}>
                <span>Ascender</span>
              </div>
              <div className="ln" style={{ top: "36%" }}>
                <span>x-height</span>
              </div>
              <div className="ln" style={{ top: "76%" }}>
                <span>Baseline</span>
              </div>
            </div>
            <div className="tags">
              <span>Type</span>
              <span>4 weights</span>
              <span>2023</span>
            </div>
          </div>
          <div className="folio">
            <span>Type</span>
            <span>06 / 08</span>
          </div>
        </>
      ),
    },
    {
      id: "process",
      className: "page tint",
      title: "Process",
      content: (
        <>
          <div className="inner">
            <span className="eyebrow">How we work</span>
            <h2>Four steps, no surprises.</h2>
            <ol className="steps">
              <li>
                <div>
                  <b>Discovery</b>
                  <small>Interviews, audits, a written brief.</small>
                </div>
                <em>1 wk</em>
              </li>
              <li>
                <div>
                  <b>Direction</b>
                  <small>Three routes, one recommendation.</small>
                </div>
                <em>2 wks</em>
              </li>
              <li>
                <div>
                  <b>Build</b>
                  <small>Weekly working demos.</small>
                </div>
                <em>4–8 wks</em>
              </li>
              <li>
                <div>
                  <b>Handover</b>
                  <small>Files, docs, and a call.</small>
                </div>
                <em>1 wk</em>
              </li>
            </ol>
          </div>
          <div className="folio">
            <span>Process</span>
            <span>07 / 08</span>
          </div>
        </>
      ),
    },
    {
      id: "contact",
      className: "page blue",
      title: "Contact",
      content: (
        <>
          <div className="inner">
            <span className="eyebrow">Contact</span>
            <h2>Say hello.</h2>
            <p className="lede">Tell us what you are making and when it has to exist.</p>
            <div className="mail" id="mail" ref={mailRef}>
              hello@hollin.studio
            </div>
            <button className="copy" id="copy" type="button" onClick={handleCopy}>
              Copy address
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
          </div>
          <div className="folio">
            <span>Back</span>
            <span>08 / 08</span>
          </div>
        </>
      ),
    },
  ];

  // Recursively render sequential spine-hinged nested pages:
  // Page 0 contains Page 1, which contains Page 2, ... up to Page 7
  const renderNestedPages = (index) => {
    if (index >= panels.length) return null;
    const panel = panels[index];

    return (
      <div
        key={panel.id}
        ref={(el) => (pageRefs.current[index] = el)}
        className={panel.className}
        onClick={(e) => {
          e.stopPropagation();
          goToPanel(index);
        }}
        style={{
          // For initial paint before JS calculates:
          // index 0 at 0deg, all subsequent at 180deg
          transform: index === 0 ? "none" : "rotateY(180deg)",
        }}
      >
        <div className="page-front">{panel.content}</div>
        <div className="page-back" />
        {index > 0 && (
          <div
            className="page-crease"
            ref={(el) => (creaseRefs.current[index] = el)}
            style={{ opacity: 0.9 }}
          />
        )}
        {renderNestedPages(index + 1)}
      </div>
    );
  };

  return (
    <>
      {/* 700vh scroll container for smooth travel */}
      <div ref={containerRef} style={{ height: "700vh" }} className="relative">
        <main
          className="stage"
          tabIndex={0}
          aria-label="Folded zine. Scroll to unfold it."
        >
          <div className="book" ref={bookRef}>
            {renderNestedPages(0)}
          </div>
        </main>
      </div>

      <div className="hud" aria-hidden="true">
        <span className="title" ref={titleRef}>
          01 / 08 · Cover
        </span>
        <div className="bar">
          <i id="bar" ref={barRef} />
        </div>
        <span className="angle" id="angle" ref={angleRef}>
          Folded cover
        </span>
      </div>
    </>
  );
}

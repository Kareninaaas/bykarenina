"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useScroll, useSpring } from "framer-motion";
import Navbar from "../components/Navbar";

const PANEL_TITLES = [
  "01 / 08 · Cover",
  "02 / 08 · Kade Transit",
  "03 / 08 · Saltmarsh Press",
  "04 / 08 · Tidal Ledger",
  "05 / 08 · Fieldnotes Grotesk",
  "06 / 08 · Process",
  "07 / 08 · Studio About",
  "08 / 08 · Contact",
];

const S_ZIGZAG = 0.22; // Point of peak 3D accordion fold
const S_FLAT = 0.38;   // Point where strip is fully flat
const TH_PEAK_DESKTOP = (52 * Math.PI) / 180;
const TH_PEAK_MOBILE = (48 * Math.PI) / 180;
const MARGIN = 24;

function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

function ease(t) {
  return t * t * t * (t * (6 * t - 15) + 10); // Smootherstep
}

export default function Home() {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const zineRef = useRef(null);
  const barRef = useRef(null);
  const angleRef = useRef(null);
  const titleRef = useRef(null);
  const mailRef = useRef(null);

  const [copyNote, setCopyNote] = useState("");

  // Scroll progress through 600vh track
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Tuned physics-based spring smoothing (stiffness: 140, damping: 22)
  const springProgress = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 22,
    restDelta: 0.0001,
  });

  const handleCopy = () => {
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
      return { vw: 1200, vh: 800, pw: 300, ph: 500, isMobile: false };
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

    if (sceneRef.current) {
      sceneRef.current.style.setProperty("--pw", `${pw}px`);
      sceneRef.current.style.setProperty("--ph", `${ph}px`);
    }

    return { vw, vh, pw, ph, isMobile };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const scene = sceneRef.current;
    const zine = zineRef.current;
    const bar = barRef.current;
    const angleEl = angleRef.current;
    const titleEl = titleRef.current;

    if (!stage || !scene || !zine || !bar || !angleEl) return;

    const panels = Array.prototype.slice.call(zine.children);
    const N = panels.length;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let dims = getDimensions();
    let lastActiveIdx = -1;
    let lastAngle = "";

    const handleResize = () => {
      dims = getDimensions();
      render(springProgress.get());
    };

    window.addEventListener("resize", handleResize);

    function render(s) {
      const { vw, vh, pw, ph, isMobile } = dims;
      let pos = 0;
      let activeIdx = 0;
      let currentTh = 0;
      let creaseOpacity = 0;

      if (isMobile) {
        // --- MOBILE: VERTICAL LEPORELLO ---
        const panMax = Math.max(0, N * ph + 2 * MARGIN - vh);

        if (s <= S_ZIGZAG) {
          // Closed tight stack -> unfolding vertically into 3D accordion
          const u1 = ease(clamp(s / S_ZIGZAG, 0, 1));
          currentTh = u1 * TH_PEAK_MOBILE;
          creaseOpacity = u1 * 0.85;

          const startPos = (vh - ph) / 2;
          const zigzagLen = N * ph * Math.cos(currentTh);
          const zigzagPos = Math.max(MARGIN, (vh - zigzagLen) / 2);
          pos = (1 - u1) * startPos + u1 * zigzagPos;

          scene.style.transform = `translateZ(${(-0.5 * ph * Math.sin(currentTh)).toFixed(1)}px)`;
          zine.style.transform = `translate3d(0,${pos.toFixed(2)}px,0)`;

          for (let k = 0; k < N; k++) {
            const odd = k % 2 === 0;
            const shiftClosed = -k * ph;
            const shiftZigzag = (odd ? k : k + 1) * ph * (Math.cos(currentTh) - 1);
            const shift = (1 - u1) * shiftClosed + u1 * shiftZigzag;
            const rot = u1 * (odd ? currentTh : -currentTh);
            const z = (1 - u1) * (-3 * k);
            panels[k].style.transform = `translateY(${shift.toFixed(2)}px) translateZ(${z.toFixed(2)}px) rotateX(${rot.toFixed(4)}rad)`;
            panels[k].style.transformOrigin = odd ? "top center" : "bottom center";
          }
          activeIdx = 0;
        } else if (s <= S_FLAT) {
          // Vertical accordion flattening
          const u2 = ease(clamp((s - S_ZIGZAG) / (S_FLAT - S_ZIGZAG), 0, 1));
          currentTh = TH_PEAK_MOBILE * (1 - u2);
          creaseOpacity = (1 - u2) * 0.85;

          const zigzagLen = N * ph * Math.cos(currentTh);
          const zigzagPos = Math.max(MARGIN, (vh - zigzagLen) / 2);
          const flatStartPos = (vh - ph) / 2;
          pos = (1 - u2) * zigzagPos + u2 * flatStartPos;

          scene.style.transform = `translateZ(${(-0.5 * ph * Math.sin(currentTh)).toFixed(1)}px)`;
          zine.style.transform = `translate3d(0,${pos.toFixed(2)}px,0)`;

          for (let k = 0; k < N; k++) {
            const odd = k % 2 === 0;
            const shift = (odd ? k : k + 1) * ph * (Math.cos(currentTh) - 1);
            const rot = odd ? currentTh : -currentTh;
            panels[k].style.transform = `translateY(${shift.toFixed(2)}px) rotateX(${rot.toFixed(4)}rad)`;
            panels[k].style.transformOrigin = odd ? "top center" : "bottom center";
          }
          activeIdx = 0;
        } else {
          // Flat vertical strip panning to center each panel
          const pProg = clamp((s - S_FLAT) / (1 - S_FLAT), 0, 1);
          currentTh = 0;
          creaseOpacity = 0;
          pos = (vh - ph) / 2 - pProg * panMax;

          scene.style.transform = "";
          zine.style.transform = `translate3d(0,${pos.toFixed(2)}px,0)`;

          for (let k = 0; k < N; k++) {
            panels[k].style.transform = "";
          }
          activeIdx = clamp(Math.round(pProg * (N - 1)), 0, N - 1);
        }
      } else {
        // --- DESKTOP: HORIZONTAL LEPORELLO ---
        const startPos = (vw - pw) / 2; // Center cover in viewport on load
        const panRange = (N - 1) * pw;

        if (s <= S_ZIGZAG) {
          // 1. Initial State: Panel 1 full-size in viewport, panels 2-8 completely folded behind
          // As s progresses, smoothly unfolds outward into 3D accordion
          const u1 = ease(clamp(s / S_ZIGZAG, 0, 1));
          currentTh = u1 * TH_PEAK_DESKTOP;
          creaseOpacity = u1 * 0.85;

          const c = Math.cos(currentTh);
          const zigzagPos = (vw - N * pw * c) / 2;
          pos = (1 - u1) * startPos + u1 * zigzagPos;

          if (!reduce) {
            scene.style.transform = `rotateX(${(4 * u1).toFixed(2)}deg) rotateY(${(-8 * u1).toFixed(2)}deg)`;
          } else {
            scene.style.transform = "";
          }
          zine.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;

          for (let k = 0; k < N; k++) {
            const odd = k % 2 === 0;
            const shiftClosed = -k * pw;
            const shiftZigzag = (odd ? k : k + 1) * pw * (c - 1);
            const shift = (1 - u1) * shiftClosed + u1 * shiftZigzag;
            const rot = u1 * (odd ? -currentTh : currentTh);
            const z = (1 - u1) * (-3 * k);

            panels[k].style.transform = `translateX(${shift.toFixed(2)}px) translateZ(${z.toFixed(2)}px) rotateY(${rot.toFixed(4)}rad)`;
            panels[k].style.transformOrigin = odd ? "left center" : "right center";
          }
          activeIdx = 0;
        } else if (s <= S_FLAT) {
          // 2. 3D accordion flattens to desk
          const u2 = ease(clamp((s - S_ZIGZAG) / (S_FLAT - S_ZIGZAG), 0, 1));
          currentTh = TH_PEAK_DESKTOP * (1 - u2);
          creaseOpacity = (1 - u2) * 0.85;

          const c = Math.cos(currentTh);
          const zigzagPos = (vw - N * pw * c) / 2;
          pos = (1 - u2) * zigzagPos + u2 * startPos;

          if (!reduce) {
            scene.style.transform = `rotateX(${(4 * (1 - u2)).toFixed(2)}deg) rotateY(${(-8 * (1 - u2)).toFixed(2)}deg)`;
          } else {
            scene.style.transform = "";
          }
          zine.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;

          for (let k = 0; k < N; k++) {
            const odd = k % 2 === 0;
            const shift = (odd ? k : k + 1) * pw * (c - 1);
            const rot = odd ? -currentTh : currentTh;

            panels[k].style.transform = `translateX(${shift.toFixed(2)}px) rotateY(${rot.toFixed(4)}rad)`;
            panels[k].style.transformOrigin = odd ? "left center" : "right center";
          }
          activeIdx = 0;
        } else {
          // 3. Fully flat strip pans so each highlighted section is placed right in the middle
          const pProgress = clamp((s - S_FLAT) / (1 - S_FLAT), 0, 1);
          currentTh = 0;
          creaseOpacity = 0;
          pos = startPos - pProgress * panRange;

          scene.style.transform = "";
          zine.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;

          for (let k = 0; k < N; k++) {
            panels[k].style.transform = "";
          }
          activeIdx = clamp(Math.round(pProgress * (N - 1)), 0, N - 1);
        }
      }

      // Dynamic crease occlusion shadow opacity
      scene.style.setProperty("--crease-opacity", creaseOpacity.toFixed(3));

      // Active panel state
      if (activeIdx !== lastActiveIdx) {
        lastActiveIdx = activeIdx;
        panels.forEach((p, idx) => {
          if (idx === activeIdx) {
            p.classList.add("active");
          } else {
            p.classList.remove("active");
          }
        });
        if (titleEl) {
          titleEl.textContent = PANEL_TITLES[activeIdx] || "Leporello · Studio Hollin";
        }
      }

      // HUD updates
      bar.style.width = `${(s * 100).toFixed(1)}%`;
      let aText = "";
      if (s < 0.04) {
        aText = "Folded zine";
      } else if (currentTh < 0.02) {
        aText = "Flat strip";
      } else {
        aText = `${Math.round((currentTh * 180) / Math.PI)}° fold`;
      }

      if (aText !== lastAngle) {
        angleEl.textContent = aText;
        lastAngle = aText;
      }
    }

    // Subscribe spring to render function
    const unsubscribe = springProgress.on("change", (latest) => {
      render(latest);
    });

    // Initial render at current scroll progress
    render(springProgress.get());

    return () => {
      window.removeEventListener("resize", handleResize);
      unsubscribe();
    };
  }, [springProgress, getDimensions]);

  // Click on any panel to scroll and center it
  const handlePanelClick = (idx) => {
    if (!containerRef.current) return;
    const targetP = idx === 0 ? 0 : S_FLAT + (idx / 7) * (1 - S_FLAT);
    const maxScroll = containerRef.current.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: targetP * maxScroll,
      behavior: "smooth",
    });
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!containerRef.current) return;
      const k = e.key;
      const maxScroll = containerRef.current.scrollHeight - window.innerHeight;
      const currentProgress = springProgress.get();

      if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown") {
        e.preventDefault();
        // Step forward to next panel stop
        let nextP = 1;
        for (let i = 0; i < 8; i++) {
          const stop = i === 0 ? S_FLAT : S_FLAT + (i / 7) * (1 - S_FLAT);
          if (stop > currentProgress + 0.02) {
            nextP = stop;
            break;
          }
        }
        window.scrollTo({ top: nextP * maxScroll, behavior: "smooth" });
      } else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp") {
        e.preventDefault();
        // Step backward to previous panel stop
        let prevP = 0;
        for (let i = 7; i >= 0; i--) {
          const stop = i === 0 ? 0 : S_FLAT + (i / 7) * (1 - S_FLAT);
          if (stop < currentProgress - 0.02) {
            prevP = stop;
            break;
          }
        }
        window.scrollTo({ top: prevP * maxScroll, behavior: "smooth" });
      } else if (k === "Home") {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (k === "End") {
        e.preventDefault();
        window.scrollTo({ top: maxScroll, behavior: "smooth" });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [springProgress]);

  const handleNavAction = (target) => {
    switch (target) {
      case "cover":
        handlePanelClick(0);
        break;
      case "work":
        handlePanelClick(1);
        break;
      case "archive":
        handlePanelClick(4);
        break;
      case "about":
        handlePanelClick(6);
        break;
      case "contact":
        handlePanelClick(7);
        break;
      default:
        handlePanelClick(0);
    }
  };

  return (
    <>
      {/* Minimalist Split Navigation Bar */}
      <Navbar onNavigate={handleNavAction} />

      {/* 600vh scroll container providing smooth travel for useScroll & useSpring */}
      <div ref={containerRef} style={{ height: "600vh" }} className="relative">
        <main
          className="stage"
          ref={stageRef}
          tabIndex={0}
          aria-label="Folded zine. Scroll to unfold it."
        >
          <div className="scene" ref={sceneRef}>
            <div className="zine" ref={zineRef}>
              {/* 01: Cover */}
              <article
                className="panel blue cover active"
                aria-label="Cover"
                onClick={() => handlePanelClick(0)}
              >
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
              </article>

              {/* 02: Transit */}
              <article
                className="panel tint"
                aria-label="Case 01, Kade Transit"
                onClick={() => handlePanelClick(1)}
              >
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
                  <span>02 / 08</span>
                </div>
              </article>

              {/* 03: Identity */}
              <article
                className="panel"
                aria-label="Case 02, Saltmarsh Press"
                onClick={() => handlePanelClick(2)}
              >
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
                  <span>03 / 08</span>
                </div>
              </article>

              {/* 04: Dashboard */}
              <article
                className="panel tint"
                aria-label="Case 03, Tidal Ledger"
                onClick={() => handlePanelClick(3)}
              >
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
                  <span>04 / 08</span>
                </div>
              </article>

              {/* 05: Type */}
              <article
                className="panel"
                aria-label="Case 04, Fieldnotes Grotesk"
                onClick={() => handlePanelClick(4)}
              >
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
                  <span>05 / 08</span>
                </div>
              </article>

              {/* 06: Process */}
              <article
                className="panel tint"
                aria-label="Process"
                onClick={() => handlePanelClick(5)}
              >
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
                  <span>06 / 08</span>
                </div>
              </article>

              {/* 07: About (moved before Contact) */}
              <article
                className="panel"
                aria-label="About the studio"
                onClick={() => handlePanelClick(6)}
              >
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
                  <span>07 / 08</span>
                </div>
              </article>

              {/* 08: Contact */}
              <article
                className="panel blue"
                aria-label="Contact"
                onClick={() => handlePanelClick(7)}
              >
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
              </article>
            </div>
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
          Folded zine
        </span>
      </div>
    </>
  );
}

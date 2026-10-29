"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useScroll, useSpring } from "framer-motion";
import Navbar from "../components/Navbar";

// Phase boundaries along the 600vh scroll progress (0 to 1)
const P_UNFOLD_START = 0.0;
const P_UNFOLD_END = 0.42;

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
  const mailRef = useRef(null);

  // References to the 7 nested hinge nodes (for panels 2 through 8)
  const hingeNodesRef = useRef([]);
  // References to the 8 visual card elements
  const cardsRef = useRef([]);

  const [copyNote, setCopyNote] = useState("");

  // Scroll progress through 600vh track
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  // Strict spring physics configuration (stiffness: 120, damping: 24)
  const springProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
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
    if (!stage || !scene || !zine) return;

    let dims = getDimensions();
    let lastActiveIdx = -1;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const handleResize = () => {
      dims = getDimensions();
      render(springProgress.get());
    };

    window.addEventListener("resize", handleResize);

    function render(s) {
      const { vw, vh, pw, ph, isMobile } = dims;
      const hinges = hingeNodesRef.current;
      const cards = cardsRef.current;
      const N = 8;

      let rootPos = 0;
      let activeIdx = 0;

      // --- PHASE 1: SEQUENTIAL ACCORDION UNPEELING (s <= P_UNFOLD_END) ---
      // Hinges 0..6 correspond to seams connecting panel 2, 3, 4, 5, 6, 7, 8
      const unfoldProgress = clamp(s / P_UNFOLD_END, 0, 1);

      // Subtle isometric depth tilt during opening motion
      if (!reduce && !isMobile) {
        const tilt = Math.sin(unfoldProgress * Math.PI);
        scene.style.transform = `rotateX(${(3.5 * tilt).toFixed(2)}deg) rotateY(${(-7 * tilt).toFixed(2)}deg)`;
      } else {
        scene.style.transform = "";
      }

      // Compute and apply angles to each nested hinge node
      for (let h = 0; h < 7; h++) {
        const node = hinges[h];
        if (!node) continue;

        // Stagger each hinge so panels peel open in an organic sequential wave
        const startH = h * 0.045;
        const durH = 0.14;
        const endH = startH + durH;

        let foldFraction = 1.0; // 1.0 = fully closed (180deg), 0.0 = fully flat (0deg)
        if (s >= endH) {
          foldFraction = 0.0;
        } else if (s > startH) {
          foldFraction = 1.0 - ease((s - startH) / durH);
        } else {
          foldFraction = 1.0;
        }

        // Alternating accordion sign: Hinge 0 folds back (-), Hinge 1 folds forward (+), etc.
        const sign = h % 2 === 0 ? -1 : 1;
        const deg = sign * foldFraction * 180;

        // Dynamic z-index and negative z-translation layer stack:
        // Panels 2..8 are placed at z = -(h + 1) * foldFraction * 1.5px
        // When folded (foldFraction -> 1), panel 1 is at z=0, panel 2 at z=-1.5px, ... panel 8 at z=-10.5px.
        // This physically separates layers in 3D depth, preventing coplanar z-fighting or bleeding!
        const zLayerOffset = -((h + 1) * foldFraction * 1.5).toFixed(2);

        if (isMobile) {
          node.style.transform = `translate3d(0,0,${zLayerOffset}px) rotateX(${deg.toFixed(3)}deg)`;
        } else {
          node.style.transform = `translate3d(0,0,${zLayerOffset}px) rotateY(${deg.toFixed(3)}deg)`;
        }

        // Realistic crease occlusion shadow tied to the hinge fold angle
        const occlusion = (foldFraction * 0.85).toFixed(3);
        node.style.setProperty("--crease-opacity", occlusion);
      }

      // --- DYNAMIC Z-INDEX, POINTER EVENTS, AND CULLING ---
      // When closed (s ~ 0), Panel 1 has the highest zIndex (20), Panel 2 has 19, ... down to Panel 8 (13).
      // When unfolded and panning (s > P_UNFOLD_END), active panel gets the highest elevation (20).
      // Panels that are closed/tucked away have pointer-events disabled to prevent ghost clicks.
      const isClosedState = s <= 0.005;

      cards.forEach((card, idx) => {
        if (!card) return;
        
        if (idx === 0) {
          card.style.zIndex = "25";
          card.style.pointerEvents = "auto";
        } else {
          // Compute hinge fold fraction for this panel
          const h = idx - 1;
          const startH = h * 0.045;
          const durH = 0.14;
          const endH = startH + durH;
          const foldFraction = s >= endH ? 0.0 : s > startH ? 1.0 - ease((s - startH) / durH) : 1.0;

          // When closed or mostly folded behind previous panels, disable pointer events
          if (isClosedState || foldFraction > 0.85) {
            card.style.pointerEvents = "none";
          } else {
            card.style.pointerEvents = "auto";
          }

          if (s <= P_UNFOLD_END) {
            // Unfolding phase: Inverted stacking order guarantees cover is on top
            card.style.zIndex = `${20 - idx}`;
          } else {
            // Showcase panning phase: Active panel elevated
            card.style.zIndex = idx === activeIdx ? "25" : `${15 - idx}`;
          }
        }
      });

      // --- PHASE 2: CENTERING & HORIZONTAL SHOWCASE PANNING ---
      if (isMobile) {
        // Mobile layout: Cover centered at start, then pan vertically
        const startY = (vh - ph) / 2;
        const panRangeY = (N - 1) * ph;

        if (s <= P_UNFOLD_END) {
          zine.style.transform = `translate3d(0,${startY.toFixed(2)}px,0)`;
          activeIdx = 0;
        } else {
          const pPan = clamp((s - P_UNFOLD_END) / (1 - P_UNFOLD_END), 0, 1);
          rootPos = startY - pPan * panRangeY;
          zine.style.transform = `translate3d(0,${rootPos.toFixed(2)}px,0)`;
          activeIdx = clamp(Math.round(pPan * (N - 1)), 0, N - 1);
        }
      } else {
        // Desktop layout: Panel 1 (Cover) starts centered at (vw - pw)/2.
        // Once completely flat, strip pans across screen centering each panel.
        const startX = (vw - pw) / 2;
        const panRangeX = (N - 1) * pw;

        if (s <= P_UNFOLD_END) {
          zine.style.transform = `translate3d(${startX.toFixed(2)}px,0,0)`;
          activeIdx = 0;
        } else {
          const pPan = clamp((s - P_UNFOLD_END) / (1 - P_UNFOLD_END), 0, 1);
          rootPos = startX - pPan * panRangeX;
          zine.style.transform = `translate3d(${rootPos.toFixed(2)}px,0,0)`;
          activeIdx = clamp(Math.round(pPan * (N - 1)), 0, N - 1);
        }
      }

      // Active panel visual highlighting
      if (activeIdx !== lastActiveIdx) {
        lastActiveIdx = activeIdx;
        cards.forEach((card, idx) => {
          if (!card) return;
          if (idx === activeIdx) {
            card.classList.add("active");
          } else {
            card.classList.remove("active");
          }
        });
      }
    }

    const unsubscribe = springProgress.on("change", (latest) => {
      render(latest);
    });

    render(springProgress.get());

    return () => {
      window.removeEventListener("resize", handleResize);
      unsubscribe();
    };
  }, [springProgress, getDimensions]);

  // Click on any panel to spring-scroll directly to it
  const handlePanelClick = (idx) => {
    if (!containerRef.current) return;
    const targetP = idx === 0 ? 0 : P_UNFOLD_END + (idx / 7) * (1 - P_UNFOLD_END);
    const maxScroll = containerRef.current.scrollHeight - window.innerHeight;
    window.scrollTo({
      top: targetP * maxScroll,
      behavior: "smooth",
    });
  };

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

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!containerRef.current) return;
      const k = e.key;
      const maxScroll = containerRef.current.scrollHeight - window.innerHeight;
      const currentP = springProgress.get();

      if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown") {
        e.preventDefault();
        let nextP = 1;
        for (let i = 0; i < 8; i++) {
          const stop = i === 0 ? P_UNFOLD_END : P_UNFOLD_END + (i / 7) * (1 - P_UNFOLD_END);
          if (stop > currentP + 0.02) {
            nextP = stop;
            break;
          }
        }
        window.scrollTo({ top: nextP * maxScroll, behavior: "smooth" });
      } else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp") {
        e.preventDefault();
        let prevP = 0;
        for (let i = 7; i >= 0; i--) {
          const stop = i === 0 ? 0 : P_UNFOLD_END + (i / 7) * (1 - P_UNFOLD_END);
          if (stop < currentP - 0.02) {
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

  return (
    <>
      {/* Minimalist Split Navigation Bar */}
      <Navbar onNavigate={handleNavAction} />

      {/* 600vh scroll container providing travel for useScroll & useSpring */}
      <div ref={containerRef} style={{ height: "600vh" }} className="relative">
        <main
          className="stage"
          ref={stageRef}
          tabIndex={0}
          aria-label="8-panel leporello zine. Scroll to unfold it."
        >
          <div className="scene" ref={sceneRef}>
            <div className="zine" ref={zineRef}>
              
              {/* ========================================================
                  Chained Parent-Child 3D Nesting Architecture:
                  Panel 1 wraps Panel 2, which wraps Panel 3, ... down to 8.
                  This guarantees physical spine hinge connectivity!
                  ======================================================== */}
              
              {/* --- PANEL 1: COVER --- */}
              <div className="panel-root">
                <article
                  className="panel-card blue cover active"
                  ref={(el) => (cardsRef.current[0] = el)}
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

                {/* --- HINGE 1 -> PANEL 2: TRANSIT --- */}
                <div
                  className="panel-node"
                  ref={(el) => (hingeNodesRef.current[0] = el)}
                >
                  <article
                    className="panel-card tint"
                    ref={(el) => (cardsRef.current[1] = el)}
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
                          <text x="82" y="77" className="svg-t">Zwolle</text>
                          <text x="132" y="77" className="svg-ts">08:14</text>
                          <text x="82" y="107" className="svg-t">Deventer</text>
                          <text x="132" y="107" className="svg-ts">08:32</text>
                          <text x="82" y="137" className="svg-t">Apeldoorn</text>
                          <text x="132" y="137" className="svg-ts">08:47</text>
                          <text x="82" y="167" className="svg-t">Dieren</text>
                          <text x="132" y="167" className="svg-ts">09:03</text>
                          <text x="82" y="199" className="svg-t">Arnhem</text>
                          <text x="132" y="199" className="svg-ts">09:16</text>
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

                  {/* --- HINGE 2 -> PANEL 3: IDENTITY --- */}
                  <div
                    className="panel-node"
                    ref={(el) => (hingeNodesRef.current[1] = el)}
                  >
                    <article
                      className="panel-card"
                      ref={(el) => (cardsRef.current[2] = el)}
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
                            Salt<br />marsh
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

                    {/* --- HINGE 3 -> PANEL 4: DASHBOARD --- */}
                    <div
                      className="panel-node"
                      ref={(el) => (hingeNodesRef.current[2] = el)}
                    >
                      <article
                        className="panel-card tint"
                        ref={(el) => (cardsRef.current[3] = el)}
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
                              <line x1="4" y1="10" x2="236" y2="10" className="st-rule" strokeDasharray="2 3" />
                              <line x1="4" y1="60" x2="236" y2="60" className="st-rule" strokeDasharray="2 3" />
                              <line x1="4" y1="110" x2="236" y2="110" className="st-ink" style={{ strokeWidth: 1.2 }} />
                              <text x="6" y="7" className="svg-ts">120k</text>
                              <rect x="4" y="75" width="20" height="35" className="s-soft" />
                              <rect x="33" y="61.7" width="20" height="48.3" className="s-soft" />
                              <rect x="62" y="67.5" width="20" height="42.5" className="s-soft" />
                              <rect x="91" y="49.2" width="20" height="60.8" className="s-soft" />
                              <rect x="120" y="52.5" width="20" height="57.5" className="s-soft" />
                              <rect x="149" y="36.7" width="20" height="73.3" className="s-blue" />
                              <rect x="178" y="29.2" width="20" height="80.8" className="s-blue" />
                              <rect x="207" y="10" width="20" height="100" className="s-pink" />
                              <text x="4" y="124" className="svg-ts">Q1 ’24</text>
                              <text x="120" y="124" className="svg-ts">Q1 ’25</text>
                              <text x="196" y="124" className="svg-ts">Q4 ’25</text>
                              <text x="4" y="144" className="svg-t">Net cash, € thousands</text>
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

                      {/* --- HINGE 4 -> PANEL 5: TYPE --- */}
                      <div
                        className="panel-node"
                        ref={(el) => (hingeNodesRef.current[3] = el)}
                      >
                        <article
                          className="panel-card"
                          ref={(el) => (cardsRef.current[4] = el)}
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
                              <div className="ln" style={{ top: "14%" }}><span>Ascender</span></div>
                              <div className="ln" style={{ top: "36%" }}><span>x-height</span></div>
                              <div className="ln" style={{ top: "76%" }}><span>Baseline</span></div>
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

                        {/* --- HINGE 5 -> PANEL 6: PROCESS --- */}
                        <div
                          className="panel-node"
                          ref={(el) => (hingeNodesRef.current[4] = el)}
                        >
                          <article
                            className="panel-card tint"
                            ref={(el) => (cardsRef.current[5] = el)}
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

                          {/* --- HINGE 6 -> PANEL 7: ABOUT --- */}
                          <div
                            className="panel-node"
                            ref={(el) => (hingeNodesRef.current[5] = el)}
                          >
                            <article
                              className="panel-card"
                              ref={(el) => (cardsRef.current[6] = el)}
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

                            {/* --- HINGE 7 -> PANEL 8: CONTACT --- */}
                            <div
                              className="panel-node"
                              ref={(el) => (hingeNodesRef.current[6] = el)}
                            >
                              <article
                                className="panel-card blue"
                                ref={(el) => (cardsRef.current[7] = el)}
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
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          </div>
        </main>
      </div>
    </>
  );
}

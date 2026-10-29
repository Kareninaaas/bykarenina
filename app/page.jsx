"use client";

import { useEffect, useRef, useState } from "react";

export default function Home() {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const zineRef = useRef(null);
  const barRef = useRef(null);
  const angleRef = useRef(null);
  const mailRef = useRef(null);

  const [copyNote, setCopyNote] = useState("");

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

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const stage = stageRef.current;
    const scene = sceneRef.current;
    const zine = zineRef.current;
    const bar = barRef.current;
    const angleEl = angleRef.current;

    if (!viewport || !track || !stage || !scene || !zine || !bar || !angleEl) {
      return;
    }

    const panels = Array.prototype.slice.call(zine.children);
    const N = panels.length;
    const TH0 = (58 * Math.PI) / 180; // fold angle at rest
    const MARGIN = 24;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let vw = 0;
    let vh = 0;
    let W = 300;
    let scrollDist = 1600;
    let target = 0;
    let cur = 0;
    let raf = 0;

    function clamp(v, a, b) {
      return Math.min(b, Math.max(a, v));
    }
    function ease(t) {
      return t * t * t * (t * (6 * t - 15) + 10); // smootherstep
    }

    function render() {
      const s = cur;
      const u = ease(clamp(s / 0.45, 0, 1)); // unfold progress
      const th = TH0 * (1 - u); // current fold angle
      const c = Math.cos(th);
      const fold = 1 - u;

      scene.style.setProperty("--fold", fold.toFixed(3));
      if (!reduce) {
        scene.style.transform = `rotateX(${(4 * fold).toFixed(2)}deg) rotateY(${(-9 * fold).toFixed(2)}deg)`;
      }

      // Horizontal placement: centre while the zine fits, then pan across the flat strip
      const width = N * W * c;
      const base = Math.max(MARGIN, (vw - width) / 2);
      const panMax = Math.max(0, N * W + 2 * MARGIN - vw);
      const pan = panMax * clamp((s - 0.3) / 0.7, 0, 1);
      zine.style.transform = `translate3d(${(base - pan).toFixed(2)}px,0,0)`;

      for (let k = 0; k < N; k++) {
        const odd = k % 2 === 0; // CSS :nth-child(odd) is index 0, 2, 4 ...
        const shift = (odd ? k : k + 1) * W * (c - 1); // pull each hinge in to the zigzag position
        const rot = odd ? -th : th;
        panels[k].style.transform = `translateX(${shift.toFixed(2)}px) rotateY(${rot.toFixed(4)}rad)`;
      }

      bar.style.width = `${(s * 100).toFixed(1)}%`;
      angleEl.textContent = `${Math.round((th * 180) / Math.PI)}° fold`;
    }

    function tick() {
      const d = target - cur;
      if (Math.abs(d) < 0.0002 || reduce) {
        cur = target;
        render();
        raf = 0;
        return;
      }
      cur += d * 0.12;
      render();
      raf = requestAnimationFrame(tick);
    }

    function kick() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function measure() {
      const keep = target;
      vw = viewport.clientWidth;
      vh = viewport.clientHeight;
      if (vw >= 1000) W = clamp(vw * 0.21, 260, 320);
      else if (vw >= 600) W = 280;
      else W = clamp(vw * 0.72, 230, 300);
      const H = clamp(vh * 0.74, 380, 560);
      scene.style.setProperty("--pw", `${W}px`);
      scene.style.setProperty("--ph", `${H}px`);
      stage.style.perspective = `${clamp(vw * 1.6, 1400, 2200)}px`;
      stage.style.width = `${vw}px`;
      scrollDist = Math.max(vw * 1.5, N * W * 0.9);
      track.style.width = `${vw + scrollDist}px`;
      viewport.scrollLeft = keep * scrollDist;
      target = keep;
      cur = keep;
      render();
    }

    const onScroll = () => {
      target = clamp(viewport.scrollLeft / scrollDist, 0, 1);
      kick();
    };

    const onWheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const mult = e.deltaMode === 1 ? 16 : 1;
      viewport.scrollLeft += e.deltaY * mult;
    };

    let drag = null;
    let moved = false;

    const onPointerDown = (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (e.target.closest("button, a")) return;
      drag = { x: e.clientX, left: viewport.scrollLeft, id: e.pointerId };
      moved = false;
    };

    const onPointerMove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!moved && Math.abs(dx) > 4) {
        moved = true;
        viewport.classList.add("dragging");
        try {
          viewport.setPointerCapture(drag.id);
        } catch {}
      }
      if (moved) viewport.scrollLeft = drag.left - dx * 1.35;
    };

    const endDrag = () => {
      drag = null;
      viewport.classList.remove("dragging");
    };

    const onClick = (e) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };

    const onKeyDown = (e) => {
      const step = vw * 0.3;
      let handled = true;
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        viewport.scrollBy({ left: step, behavior: reduce ? "auto" : "smooth" });
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        viewport.scrollBy({ left: -step, behavior: reduce ? "auto" : "smooth" });
      } else if (e.key === "Home") {
        viewport.scrollTo({ left: 0, behavior: reduce ? "auto" : "smooth" });
      } else if (e.key === "End") {
        viewport.scrollTo({ left: scrollDist, behavior: reduce ? "auto" : "smooth" });
      } else {
        handled = false;
      }
      if (handled && !(e.target.closest && e.target.closest("button"))) {
        e.preventDefault();
      }
    };

    viewport.addEventListener("scroll", onScroll, { passive: true });
    viewport.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("pointerdown", onPointerDown);
    viewport.addEventListener("pointermove", onPointerMove);
    viewport.addEventListener("pointerup", endDrag);
    viewport.addEventListener("pointercancel", endDrag);
    viewport.addEventListener("click", onClick, true);
    viewport.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", measure);

    measure();
    try {
      viewport.focus({ preventScroll: true });
    } catch {}

    return () => {
      if (raf) cancelAnimationFrame(raf);
      viewport.removeEventListener("scroll", onScroll);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", endDrag);
      viewport.removeEventListener("pointercancel", endDrag);
      viewport.removeEventListener("click", onClick, true);
      viewport.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <>
      <main
        className="viewport"
        id="viewport"
        ref={viewportRef}
        tabIndex={0}
        aria-label="Accordion zine. Scroll, drag, or use the arrow keys to unfold it."
      >
        <div className="track" id="track" ref={trackRef}>
          <div className="stage" id="stage" ref={stageRef}>
            <div className="scene" id="scene" ref={sceneRef}>
              <div className="zine" id="zine" ref={zineRef}>
                {/* 01: Cover */}
                <article className="panel blue cover" aria-label="Cover">
                  <div className="inner">
                    <span className="eyebrow">Selected work · Vol. 04</span>
                    <h1>Hol&shy;lin</h1>
                    <p className="sub">
                      An independent design studio. Eight panels, four projects, one long fold.
                    </p>
                    <span className="dot" />
                    <span className="hint">Scroll, drag or press → to unfold</span>
                  </div>
                  <div className="folio">
                    <span>Cover</span>
                    <span>01 / 08</span>
                  </div>
                </article>

                {/* 02: About */}
                <article className="panel" aria-label="About the studio">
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
                </article>

                {/* 03: Transit */}
                <article className="panel tint" aria-label="Case 01, Kade Transit">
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
                </article>

                {/* 04: Identity */}
                <article className="panel" aria-label="Case 02, Saltmarsh Press">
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
                </article>

                {/* 05: Dashboard */}
                <article className="panel tint" aria-label="Case 03, Tidal Ledger">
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
                </article>

                {/* 06: Type */}
                <article className="panel" aria-label="Case 04, Fieldnotes Grotesk">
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
                </article>

                {/* 07: Process */}
                <article className="panel tint" aria-label="Process">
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
                </article>

                {/* 08: Contact */}
                <article className="panel blue" aria-label="Contact">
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
      </main>

      <div className="hud" aria-hidden="true">
        <span className="title">Leporello · Studio Hollin</span>
        <div className="bar">
          <i id="bar" ref={barRef} />
        </div>
        <span className="angle" id="angle" ref={angleRef}>
          58° fold
        </span>
      </div>
    </>
  );
}

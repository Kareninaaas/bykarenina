"use client";

import { useEffect, useRef, useState } from "react";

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

export default function Home() {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const zineRef = useRef(null);
  const barRef = useRef(null);
  const angleRef = useRef(null);
  const titleRef = useRef(null);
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
    const titleEl = titleRef.current;

    if (!viewport || !track || !stage || !scene || !zine || !bar || !angleEl) {
      return;
    }

    const panels = Array.prototype.slice.call(zine.children);
    const N = panels.length;

    const mq = window.matchMedia("(max-width: 768px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const MARGIN = 24;

    // Layout configuration
    let mobile = false;
    let vw = 0;
    let vh = 0;
    let PW = 300;
    let PH = 500;
    let S = 300;
    let scrollDist = 2000;

    // Timeline landmarks
    const S_ZIGZAG = 0.2; // point of maximum 3D accordion fold
    const S_FLAT = 0.38; // point where zine is fully flat
    const TH_PEAK = (52 * Math.PI) / 180; // accordion peak fold angle

    let stops = [0];

    // Animation state
    let target = 0;
    let cur = 0;
    let raf = 0;
    let wheelT = 0;
    let lastAngle = "";
    let lastActiveIdx = -1;

    function clamp(v, a, b) {
      return Math.min(b, Math.max(a, v));
    }
    function ease(t) {
      return t * t * t * (t * (6 * t - 15) + 10); // smootherstep
    }

    function render() {
      const s = cur;
      let pos = 0;
      let activeIdx = 0;
      let currentTh = 0;
      let foldShade = 0;

      if (mobile) {
        // Mobile vertical fold logic
        const panMax = Math.max(0, N * S + 2 * MARGIN - vh);

        if (s <= S_ZIGZAG) {
          // Closed booklet unfolding into vertical accordion
          const u1 = ease(clamp(s / S_ZIGZAG, 0, 1));
          currentTh = u1 * (48 * Math.PI) / 180;
          foldShade = u1 * 0.7;

          const startPos = (vh - PH) / 2;
          const zigzagLen = N * PH * Math.cos(currentTh);
          const zigzagPos = Math.max(MARGIN, (vh - zigzagLen) / 2);
          pos = (1 - u1) * startPos + u1 * zigzagPos;

          scene.style.transform = `translateZ(${(-0.5 * PH * Math.sin(currentTh)).toFixed(1)}px)`;
          zine.style.transform = `translate3d(0,${pos.toFixed(2)}px,0)`;

          for (let k = 0; k < N; k++) {
            const odd = k % 2 === 0;
            const shiftClosed = -k * PH;
            const shiftZigzag = (odd ? k : k + 1) * PH * (Math.cos(currentTh) - 1);
            const shift = (1 - u1) * shiftClosed + u1 * shiftZigzag;
            const rot = u1 * (odd ? currentTh : -currentTh);
            const z = (1 - u1) * (-2.5 * k);
            panels[k].style.transform = `translateY(${shift.toFixed(2)}px) translateZ(${z.toFixed(2)}px) rotateX(${rot.toFixed(4)}rad)`;
          }
          activeIdx = 0;
        } else if (s <= S_FLAT) {
          // Vertical accordion flattening
          const u2 = ease(clamp((s - S_ZIGZAG) / (S_FLAT - S_ZIGZAG), 0, 1));
          currentTh = (48 * Math.PI / 180) * (1 - u2);
          foldShade = (1 - u2) * 0.7;

          const zigzagLen = N * PH * Math.cos(currentTh);
          const zigzagPos = Math.max(MARGIN, (vh - zigzagLen) / 2);
          const flatStartPos = (vh - PH) / 2;
          pos = (1 - u2) * zigzagPos + u2 * flatStartPos;

          scene.style.transform = `translateZ(${(-0.5 * PH * Math.sin(currentTh)).toFixed(1)}px)`;
          zine.style.transform = `translate3d(0,${pos.toFixed(2)}px,0)`;

          for (let k = 0; k < N; k++) {
            const odd = k % 2 === 0;
            const shift = (odd ? k : k + 1) * PH * (Math.cos(currentTh) - 1);
            const rot = odd ? currentTh : -currentTh;
            panels[k].style.transform = `translateY(${shift.toFixed(2)}px) rotateX(${rot.toFixed(4)}rad)`;
          }
          activeIdx = 0;
        } else {
          // Flattened strip panning through sections
          const pProg = clamp((s - S_FLAT) / (1 - S_FLAT), 0, 1);
          currentTh = 0;
          foldShade = 0;
          pos = (vh - PH) / 2 - pProg * panMax;

          scene.style.transform = "";
          zine.style.transform = `translate3d(0,${pos.toFixed(2)}px,0)`;

          for (let k = 0; k < N; k++) {
            panels[k].style.transform = "";
          }
          activeIdx = clamp(Math.round(pProg * (N - 1)), 0, N - 1);
        }
      } else {
        // Desktop horizontal fold logic
        const startPos = (vw - PW) / 2; // Center cover on screen
        const panRange = (N - 1) * PW;

        if (s <= S_ZIGZAG) {
          // Phase 1: Folded booklet sitting in front -> unfolds into 3D accordion zigzag
          const u1 = ease(clamp(s / S_ZIGZAG, 0, 1));
          currentTh = u1 * TH_PEAK;
          foldShade = u1 * 0.75;

          const c = Math.cos(currentTh);
          const zigzagPos = (vw - N * PW * c) / 2;
          pos = (1 - u1) * startPos + u1 * zigzagPos;

          if (!reduce) {
            scene.style.transform = `rotateX(${(4 * u1).toFixed(2)}deg) rotateY(${(-8 * u1).toFixed(2)}deg)`;
          } else {
            scene.style.transform = "";
          }
          zine.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;

          for (let k = 0; k < N; k++) {
            const odd = k % 2 === 0;
            const shiftClosed = -k * PW;
            const shiftZigzag = (odd ? k : k + 1) * PW * (c - 1);
            const shift = (1 - u1) * shiftClosed + u1 * shiftZigzag;
            const rot = u1 * (odd ? -currentTh : currentTh);
            const z = (1 - u1) * (-3 * k);
            panels[k].style.transform = `translateX(${shift.toFixed(2)}px) translateZ(${z.toFixed(2)}px) rotateY(${rot.toFixed(4)}rad)`;
          }
          activeIdx = 0;
        } else if (s <= S_FLAT) {
          // Phase 2: 3D accordion flattens to desk
          const u2 = ease(clamp((s - S_ZIGZAG) / (S_FLAT - S_ZIGZAG), 0, 1));
          currentTh = TH_PEAK * (1 - u2);
          foldShade = (1 - u2) * 0.75;

          const c = Math.cos(currentTh);
          const zigzagPos = (vw - N * PW * c) / 2;
          pos = (1 - u2) * zigzagPos + u2 * startPos;

          if (!reduce) {
            scene.style.transform = `rotateX(${(4 * (1 - u2)).toFixed(2)}deg) rotateY(${(-8 * (1 - u2)).toFixed(2)}deg)`;
          } else {
            scene.style.transform = "";
          }
          zine.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;

          for (let k = 0; k < N; k++) {
            const odd = k % 2 === 0;
            const shift = (odd ? k : k + 1) * PW * (c - 1);
            const rot = odd ? -currentTh : currentTh;
            panels[k].style.transform = `translateX(${shift.toFixed(2)}px) rotateY(${rot.toFixed(4)}rad)`;
          }
          activeIdx = 0;
        } else {
          // Phase 3: Flat strip pans so each highlighted section is placed right in the middle
          const pProgress = clamp((s - S_FLAT) / (1 - S_FLAT), 0, 1);
          currentTh = 0;
          foldShade = 0;
          pos = startPos - pProgress * panRange;

          scene.style.transform = "";
          zine.style.transform = `translate3d(${pos.toFixed(2)}px,0,0)`;

          for (let k = 0; k < N; k++) {
            panels[k].style.transform = "";
          }
          activeIdx = clamp(Math.round(pProgress * (N - 1)), 0, N - 1);
        }
      }

      scene.style.setProperty("--fold", foldShade.toFixed(3));

      // Highlight active panel in center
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

      bar.style.width = `${(s * 100).toFixed(1)}%`;
      let aText = "";
      if (s < 0.05) {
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

    function tick() {
      const d = target - cur;
      if (Math.abs(d) < 0.0002 || reduce) {
        cur = target;
        render();
        raf = 0;
        return;
      }
      cur += d * 0.14;
      render();
      raf = requestAnimationFrame(tick);
    }

    function kick() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    function measure() {
      const keep = target;
      mobile = mq.matches;
      vw = viewport.clientWidth;
      vh = viewport.clientHeight;

      if (mobile) {
        PW = Math.min(vw * 0.85, 440);
        PH = clamp(vh * 0.6, 340, 560);
        S = PH;
        scrollDist = Math.max(vh * 2.2, 1600);
        track.style.width = "100%";
        stage.style.perspective = "1200px";
        viewport.scrollLeft = 0;

        // Mobile stops
        stops = [0];
        for (let i = 0; i < N; i++) {
          const sI = S_FLAT + (1 - S_FLAT) * (i / (N - 1));
          stops.push(sI);
        }
      } else {
        if (vw >= 1000) PW = clamp(vw * 0.22, 270, 330);
        else if (vw >= 600) PW = 280;
        else PW = clamp(vw * 0.72, 230, 300);
        PH = clamp(vh * 0.74, 380, 560);
        S = PW;
        scrollDist = Math.max(vw * 2.2, (N + 1) * S * 1.3);
        track.style.width = `${vw + scrollDist}px`;
        stage.style.perspective = `${clamp(vw * 1.6, 1400, 2200)}px`;
        viewport.scrollLeft = keep * scrollDist;

        // Desktop stops: Stop 0 is closed folded zine, then each section centered
        stops = [0];
        for (let i = 0; i < N; i++) {
          const sI = S_FLAT + (1 - S_FLAT) * (i / (N - 1));
          stops.push(sI);
        }
      }

      scene.style.setProperty("--pw", `${PW}px`);
      scene.style.setProperty("--ph", `${PH}px`);
      stage.style.width = `${vw}px`;
      target = keep;
      cur = keep;
      render();
    }

    function nearestStop(s) {
      let best = stops[0];
      let bd = Infinity;
      for (let i = 0; i < stops.length; i++) {
        const d = Math.abs(stops[i] - s);
        if (d < bd) {
          bd = d;
          best = stops[i];
        }
      }
      return best;
    }

    function stepStop(dir) {
      let idx = 0;
      let bd = Infinity;
      for (let i = 0; i < stops.length; i++) {
        const d = Math.abs(stops[i] - target);
        if (d < bd) {
          bd = d;
          idx = i;
        }
      }
      idx = clamp(idx + dir, 0, stops.length - 1);
      target = stops[idx];
      if (!mobile) {
        viewport.scrollTo({
          left: target * scrollDist,
          behavior: reduce ? "auto" : "smooth",
        });
      }
      kick();
    }

    function snapTo(s) {
      target = nearestStop(clamp(s, 0, 1));
      if (!mobile) {
        viewport.scrollTo({
          left: target * scrollDist,
          behavior: reduce ? "auto" : "smooth",
        });
      }
      kick();
    }

    function goToPanel(index) {
      if (index >= 0 && index < N) {
        const sI = stops[index + 1];
        target = sI;
        if (!mobile) {
          viewport.scrollTo({
            left: sI * scrollDist,
            behavior: reduce ? "auto" : "smooth",
          });
        }
        kick();
      }
    }

    // Native scroll event
    const onScroll = () => {
      if (mobile) return;
      target = clamp(viewport.scrollLeft / scrollDist, 0, 1);
      kick();
    };

    // Wheel event (snaps to nearest panel after scrolling pauses)
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      const mult = e.deltaMode === 1 ? 16 : 1;
      if (mobile) {
        target = clamp(target + (e.deltaY * mult) / scrollDist, 0, 1);
        kick();
        clearTimeout(wheelT);
        wheelT = window.setTimeout(() => {
          snapTo(target);
        }, 140);
      } else {
        viewport.scrollLeft += e.deltaY * mult;
        clearTimeout(wheelT);
        wheelT = window.setTimeout(() => {
          snapTo(target);
        }, 180);
      }
    };

    // Mobile touch events
    let touchY0 = 0;
    const onTouchStart = (e) => {
      if (!mobile || e.touches.length !== 1) return;
      touchY0 = e.touches[0].clientY;
      clearTimeout(wheelT);
    };

    const onTouchMove = (e) => {
      if (!mobile || e.touches.length !== 1) return;
      const y = e.touches[0].clientY;
      const dy = touchY0 - y;
      touchY0 = y;
      target = clamp(target + (dy * 1.5) / scrollDist, 0, 1);
      kick();
    };

    const onTouchEnd = () => {
      if (mobile) {
        snapTo(target);
      }
    };

    // Click on panel to center it
    const onClick = (e) => {
      const panelEl = e.target.closest(".panel");
      if (panelEl && !e.target.closest("button, a")) {
        const idx = panels.indexOf(panelEl);
        if (idx !== -1) {
          goToPanel(idx);
        }
      }
    };

    // Keyboard arrow navigation
    const onKeyDown = (e) => {
      let handled = true;
      const k = e.key;
      if (k === "ArrowDown" || k === "ArrowRight" || k === "PageDown") {
        stepStop(1);
      } else if (k === "ArrowUp" || k === "ArrowLeft" || k === "PageUp") {
        stepStop(-1);
      } else if (k === "Home") {
        target = 0;
        if (!mobile) {
          viewport.scrollTo({ left: 0, behavior: reduce ? "auto" : "smooth" });
        }
        kick();
      } else if (k === "End") {
        target = 1;
        if (!mobile) {
          viewport.scrollTo({ left: scrollDist, behavior: reduce ? "auto" : "smooth" });
        }
        kick();
      } else {
        handled = false;
      }
      if (handled && !(e.target.closest && e.target.closest("button"))) {
        e.preventDefault();
      }
    };

    viewport.addEventListener("scroll", onScroll, { passive: true });
    viewport.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    viewport.addEventListener("touchmove", onTouchMove, { passive: true });
    viewport.addEventListener("touchend", onTouchEnd);
    viewport.addEventListener("click", onClick);
    viewport.addEventListener("keydown", onKeyDown);

    window.addEventListener("resize", measure);
    if (mq.addEventListener) {
      mq.addEventListener("change", measure);
    } else if (mq.addListener) {
      mq.addListener(measure);
    }

    measure();
    try {
      viewport.focus({ preventScroll: true });
    } catch {}

    return () => {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(wheelT);
      viewport.removeEventListener("scroll", onScroll);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("touchstart", onTouchStart);
      viewport.removeEventListener("touchmove", onTouchMove);
      viewport.removeEventListener("touchend", onTouchEnd);
      viewport.removeEventListener("click", onClick);
      viewport.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", measure);
      if (mq.removeEventListener) {
        mq.removeEventListener("change", measure);
      } else if (mq.removeListener) {
        mq.removeListener(measure);
      }
    };
  }, []);

  return (
    <>
      <main
        className="viewport"
        id="viewport"
        ref={viewportRef}
        tabIndex={0}
        aria-label="Folded zine. Scroll or use arrow keys to unfold it."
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
                    <span className="hint">
                      <span className="d">Scroll or press → to unfold</span>
                      <span className="m">Scroll down to unfold</span>
                    </span>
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

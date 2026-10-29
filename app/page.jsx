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

    // Layout state
    let mobile = false;
    let TH0 = (58 * Math.PI) / 180;
    let vw = 0;
    let vh = 0;
    let PW = 300;
    let PH = 500;
    let S = 300;
    let stageLen = 0;
    let panMax = 0;
    let scrollDist = 1600;
    let uEnd = 0.4;
    let stops = [0];

    // Animation state
    let target = 0;
    let cur = 0;
    let raf = 0;
    let pull = null;
    let wheelT = 0;
    let suppressT = 0;
    let suppress = false;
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
      const u = ease(clamp(s / uEnd, 0, 1));
      const th = TH0 * (1 - u);
      const c = Math.cos(th);
      const fold = 1 - u;

      scene.style.setProperty("--fold", fold.toFixed(3));

      let pos = 0;
      let activeIdx = 0;

      if (mobile) {
        // Vertical mobile layout
        const length = N * S * c;
        const base = Math.max(MARGIN, (stageLen - length) / 2);
        const pan = panMax * clamp((s - uEnd) / (1 - uEnd), 0, 1);
        pos = (base - pan).toFixed(2);

        scene.style.transform = `translateZ(${(-0.5 * PH * Math.sin(th)).toFixed(1)}px)`;
        zine.style.transform = `translate3d(0,${pos}px,0)`;

        // Mobile active index
        let best = 0;
        let bd = Infinity;
        for (let i = 0; i < N; i++) {
          const panI = MARGIN + i * S + S / 2 - vh / 2;
          const sI = panMax > 0 ? uEnd + (1 - uEnd) * clamp(panI / panMax, 0, 1) : uEnd;
          const d = Math.abs(sI - s);
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
        activeIdx = best;
      } else {
        // Desktop layout: places each highlighted section right in the middle of the screen
        const startPos = (vw - N * PW * Math.cos(TH0)) / 2;
        const panRange = (N - 1) * PW;
        const pProgress = clamp((s - uEnd) / (1 - uEnd), 0, 1);
        const flatPos = (vw - PW) / 2 - pProgress * panRange;

        // Smooth transition from centered folded stack to centered active panel
        const rawPos = s < uEnd ? (1 - u) * startPos + u * ((vw - PW) / 2) : flatPos;
        pos = rawPos.toFixed(2);

        scene.style.transform = reduce
          ? ""
          : `rotateX(${(4 * fold).toFixed(2)}deg) rotateY(${(-9 * fold).toFixed(2)}deg)`;
        zine.style.transform = `translate3d(${pos}px,0,0)`;

        // Determine active section index centered in the middle of the screen
        if (s < uEnd * 0.4) {
          activeIdx = 0;
        } else {
          activeIdx = clamp(Math.round(pProgress * (N - 1)), 0, N - 1);
        }
      }

      // Panel hinges & 3D transformations
      for (let k = 0; k < N; k++) {
        const odd = k % 2 === 0;
        const shift = ((odd ? k : k + 1) * S * (c - 1)).toFixed(2);
        if (mobile) {
          panels[k].style.transform = `translateY(${shift}px) rotateX(${(odd ? th : -th).toFixed(4)}rad)`;
        } else {
          panels[k].style.transform = `translateX(${shift}px) rotateY(${(odd ? -th : th).toFixed(4)}rad)`;
        }
      }

      // Highlight the active panel centered on screen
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
      const a = `${Math.round((th * 180) / Math.PI)}° fold`;
      if (a !== lastAngle) {
        angleEl.textContent = a;
        lastAngle = a;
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
      cur += d * (pull ? 0.4 : 0.14);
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
        TH0 = (54 * Math.PI) / 180;
        PW = Math.min(vw * 0.85, 440);
        PH = clamp(vh * 0.6, 340, 560);
        S = PH;
        stageLen = vh;
        panMax = Math.max(0, N * S + 2 * MARGIN - vh);
        const d1 = vh * 0.85;
        scrollDist = Math.max(1, d1 + panMax);
        uEnd = d1 / scrollDist;
        track.style.width = "100%";
        stage.style.perspective = "1200px";
        viewport.scrollLeft = 0;

        stops = [0];
        for (let i = 0; i < N; i++) {
          const panI = MARGIN + i * S + S / 2 - vh / 2;
          const sI = panMax > 0 ? uEnd + (1 - uEnd) * clamp(panI / panMax, 0, 1) : uEnd;
          if (sI - stops[stops.length - 1] > 0.004) stops.push(sI);
        }
      } else {
        TH0 = (58 * Math.PI) / 180;
        if (vw >= 1000) PW = clamp(vw * 0.22, 270, 330);
        else if (vw >= 600) PW = 280;
        else PW = clamp(vw * 0.72, 230, 300);
        PH = clamp(vh * 0.74, 380, 560);
        S = PW;
        stageLen = vw;
        uEnd = 0.35;
        scrollDist = Math.max(vw * 2, (N + 1) * S * 1.2);
        track.style.width = `${vw + scrollDist}px`;
        stage.style.perspective = `${clamp(vw * 1.6, 1400, 2200)}px`;
        viewport.scrollLeft = keep * scrollDist;

        // Desktop stops: exact snap positions that center each highlighted section
        stops = [0]; // 0: folded state in center
        for (let i = 0; i < N; i++) {
          const sI = uEnd + (1 - uEnd) * (i / (N - 1));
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

    function gainAt(s) {
      return s < uEnd ? 1.6 : 1;
    }

    function pullStart(y, t) {
      pull = { y0: y, last: y, moved: false, samples: [{ t, y }] };
      clearTimeout(wheelT);
    }

    function pullMove(y, t, ev) {
      if (!pull) return;
      if (!pull.moved) {
        if (Math.abs(y - pull.y0) < 6) return;
        pull.moved = true;
        pull.last = pull.y0;
        suppress = true;
      }
      if (ev && ev.cancelable) ev.preventDefault();
      const dpx = pull.last - y;
      pull.last = y;
      target = clamp(target + (dpx * gainAt(target)) / scrollDist, 0, 1);
      pull.samples.push({ t, y });
      while (pull.samples.length > 2 && t - pull.samples[0].t > 100) {
        pull.samples.shift();
      }
      kick();
    }

    function pullEnd(cancel) {
      const p = pull;
      pull = null;
      clearTimeout(suppressT);
      suppressT = window.setTimeout(() => {
        suppress = false;
      }, 350);
      if (!p || !p.moved) return;
      const a = p.samples[0];
      const b = p.samples[p.samples.length - 1];
      const dt = Math.max(1, b.t - a.t);
      let v = cancel ? 0 : (a.y - b.y) / dt;
      if (Math.abs(v) < 0.05) v = 0;
      const coast = (v * gainAt(target) * 260) / scrollDist;
      snapTo(target + coast);
    }

    const onTouchStart = (e) => {
      if (!mobile || e.touches.length !== 1) return;
      pullStart(e.touches[0].clientY, e.timeStamp);
    };

    const onTouchMove = (e) => {
      if (!mobile || !pull) return;
      pullMove(e.touches[0].clientY, e.timeStamp, e);
    };

    const onTouchEnd = () => {
      if (mobile) pullEnd(false);
    };

    const onTouchCancel = () => {
      if (mobile) pullEnd(true);
    };

    const onScroll = () => {
      if (mobile) return;
      target = clamp(viewport.scrollLeft / scrollDist, 0, 1);
      kick();
    };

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

    let drag = null;
    let moved = false;

    const onPointerDown = (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      if (e.target.closest("button, a")) return;
      if (mobile) {
        pullStart(e.clientY, e.timeStamp);
        drag = { id: e.pointerId, pull: true };
        return;
      }
      drag = { x: e.clientX, left: viewport.scrollLeft, id: e.pointerId };
      moved = false;
    };

    const onPointerMove = (e) => {
      if (!drag || e.pointerType !== "mouse") return;
      if (drag.pull) {
        if (pull && !pull.moved && Math.abs(e.clientY - pull.y0) >= 6) {
          viewport.classList.add("dragging");
          try {
            viewport.setPointerCapture(drag.id);
          } catch {}
        }
        pullMove(e.clientY, e.timeStamp, e);
        return;
      }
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

    const endMouseDrag = () => {
      if (drag && drag.pull) pullEnd(false);
      drag = null;
      viewport.classList.remove("dragging");
      if (moved && !mobile) {
        snapTo(target);
      }
    };

    const onClick = (e) => {
      if (moved || suppress) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
        return;
      }

      // Check if user clicked on a panel directly to center it in the middle of the screen
      const panelEl = e.target.closest(".panel");
      if (panelEl && !e.target.closest("button, a")) {
        const idx = panels.indexOf(panelEl);
        if (idx !== -1) {
          goToPanel(idx);
        }
      }
    };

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

    viewport.addEventListener("touchstart", onTouchStart, { passive: true });
    viewport.addEventListener("touchmove", onTouchMove, { passive: false });
    viewport.addEventListener("touchend", onTouchEnd);
    viewport.addEventListener("touchcancel", onTouchCancel);
    viewport.addEventListener("scroll", onScroll, { passive: true });
    viewport.addEventListener("wheel", onWheel, { passive: false });
    viewport.addEventListener("pointerdown", onPointerDown);
    viewport.addEventListener("pointermove", onPointerMove);
    viewport.addEventListener("pointerup", endMouseDrag);
    viewport.addEventListener("pointercancel", endMouseDrag);
    viewport.addEventListener("click", onClick, true);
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
      clearTimeout(suppressT);
      viewport.removeEventListener("touchstart", onTouchStart);
      viewport.removeEventListener("touchmove", onTouchMove);
      viewport.removeEventListener("touchend", onTouchEnd);
      viewport.removeEventListener("touchcancel", onTouchCancel);
      viewport.removeEventListener("scroll", onScroll);
      viewport.removeEventListener("wheel", onWheel);
      viewport.removeEventListener("pointerdown", onPointerDown);
      viewport.removeEventListener("pointermove", onPointerMove);
      viewport.removeEventListener("pointerup", endMouseDrag);
      viewport.removeEventListener("pointercancel", endMouseDrag);
      viewport.removeEventListener("click", onClick, true);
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
        aria-label="Accordion zine. Scroll, drag, swipe, or use the arrow keys to unfold it."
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
                      <span className="d">Scroll, drag or press → to unfold</span>
                      <span className="m">Swipe up to unfold</span>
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
          58° fold
        </span>
      </div>
    </>
  );
}

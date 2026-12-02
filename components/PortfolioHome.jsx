"use client";

import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useScroll, useSpring } from "framer-motion";
import { useRouter } from "next/navigation";
import Navbar from "../components/Navbar";
import Preloader from "../components/Preloader";
import { observeAssetsReady } from "@/lib/preload-assets";

// Phase boundaries along the 550vh scroll progress (0 to 1)
const P_UNFOLD_END = 0.42;

function clamp(v, a, b) {
  return Math.min(b, Math.max(a, v));
}

function ease(t) {
  return t * t * t * (t * (6 * t - 15) + 10); // Smootherstep
}

function buildBandPath(dx, cy) {
  const cx = 26;
  const hw = 6;
  const px = cx + dx;
  const c1y = cy * 0.45;
  const c2y = cy * 0.55;
  const c3y = cy + (400 - cy) * 0.45;
  const c4y = cy + (400 - cy) * 0.55;

  return [
    `M ${(cx - hw).toFixed(2)} 0`,
    `C ${(cx - hw).toFixed(2)} ${c1y.toFixed(2)}, ${(px - hw).toFixed(2)} ${c2y.toFixed(2)}, ${(px - hw).toFixed(2)} ${cy.toFixed(2)}`,
    `C ${(px - hw).toFixed(2)} ${c3y.toFixed(2)}, ${(cx - hw).toFixed(2)} ${c4y.toFixed(2)}, ${(cx - hw).toFixed(2)} 400`,
    `L ${(cx + hw).toFixed(2)} 400`,
    `C ${(cx + hw).toFixed(2)} ${c4y.toFixed(2)}, ${(px + hw).toFixed(2)} ${c3y.toFixed(2)}, ${(px + hw).toFixed(2)} ${cy.toFixed(2)}`,
    `C ${(px + hw).toFixed(2)} ${c2y.toFixed(2)}, ${(cx + hw).toFixed(2)} ${c1y.toFixed(2)}, ${(cx + hw).toFixed(2)} 0`,
    "Z",
  ].join(" ");
}

/**
 * @param {{
 *   initialStudies?: Array<{
 *     slug: string;
 *     title: string;
 *     summary?: string;
 *     overline?: string;
 *     thumbnailUrl?: string;
 *     active?: boolean;
 *     clickable?: boolean;
 *   }>;
 * }} props
 */
export default function PortfolioHome({ initialStudies = [] }) {
  const router = useRouter();
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const zineRef = useRef(null);
  const mailRef = useRef(null);
  const scrollSignifierRef = useRef(null);
  const zigzagActiveRef = useRef(null);

  // References to the nested hinge nodes
  const hingeNodesRef = useRef([]);
  // References to the visual card elements
  const cardsRef = useRef([]);

  const [copyNote, setCopyNote] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [assetProgress, setAssetProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);

  useEffect(() => {
    return observeAssetsReady({
      root: containerRef.current,
      extraUrls: [
        "/sky-noise.png",
        "/hero-noise.png",
        "/paper-texture.png",
        "/about-portrait.png",
      ],
      timeoutMs: 18000,
      onProgress: setAssetProgress,
      onReady: () => setAssetsReady(true),
    });
  }, []);
  const activeIdxRef = useRef(0);
  const bandPathRef = useRef(null);
  const bandStateRef = useRef({
    targetDx: 0,
    targetCy: 200,
    dx: 0,
    cy: 200,
    rafId: null,
  });

  const startBandLoop = useCallback(() => {
    const state = bandStateRef.current;
    if (state.rafId !== null) return;

    const tick = () => {
      state.dx += (state.targetDx - state.dx) * 0.22;
      state.cy += (state.targetCy - state.cy) * 0.22;

      if (bandPathRef.current) {
        bandPathRef.current.setAttribute("d", buildBandPath(state.dx, state.cy));
      }

      const settled =
        Math.abs(state.targetDx - state.dx) < 0.05 &&
        Math.abs(state.targetCy - state.cy) < 0.2;

      if (settled && state.targetDx === 0) {
        state.dx = 0;
        if (bandPathRef.current) {
          bandPathRef.current.setAttribute("d", buildBandPath(0, 200));
        }
        state.rafId = null;
        return;
      }

      state.rafId = window.requestAnimationFrame(tick);
    };

    state.rafId = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const state = bandStateRef.current;
    return () => {
      if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
      }
    };
  }, []);

  const handleBandMouseMove = (e) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const normY = clamp((e.clientY - rect.top) / Math.max(1, rect.height), 0.1, 0.9);
    bandStateRef.current.targetDx = clamp(relX * 0.75, -16, 16);
    bandStateRef.current.targetCy = normY * 400;
    startBandLoop();
  };

  const handleBandMouseLeave = () => {
    bandStateRef.current.targetDx = 0;
    startBandLoop();
  };

  // Custom circular "CLICK ME" cursor for case study cards
  const [cursorVisible, setCursorVisible] = useState(false);
  const [cursorClicking, setCursorClicking] = useState(false);
  const cursorPosRef = useRef(null);
  const cursorStateRef = useRef({
    tx: 0,
    ty: 0,
    cx: 0,
    cy: 0,
    active: false,
    rafId: null,
  });
  const cursorPulseTimerRef = useRef(null);
  const navTimerRef = useRef(null);

  const startCursorLoop = useCallback(() => {
    const state = cursorStateRef.current;
    if (state.rafId !== null) return;

    const tick = () => {
      state.cx += (state.tx - state.cx) * 0.28;
      state.cy += (state.ty - state.cy) * 0.28;

      if (cursorPosRef.current) {
        cursorPosRef.current.style.transform = `translate3d(${state.cx.toFixed(1)}px, ${state.cy.toFixed(1)}px, 0)`;
      }

      const settled =
        Math.abs(state.tx - state.cx) < 0.2 &&
        Math.abs(state.ty - state.cy) < 0.2;

      if (!state.active && settled) {
        state.rafId = null;
        return;
      }

      state.rafId = window.requestAnimationFrame(tick);
    };

    state.rafId = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    const cursorState = cursorStateRef.current;
    return () => {
      if (cursorState.rafId !== null) cancelAnimationFrame(cursorState.rafId);
      if (cursorPulseTimerRef.current) clearTimeout(cursorPulseTimerRef.current);
      if (navTimerRef.current) clearTimeout(navTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!cursorVisible) return;
    const hideIfOutside = () => {
      const { tx, ty } = cursorStateRef.current;
      const el = document.elementFromPoint(tx, ty);
      if (!el?.closest?.(".case-study-card--clickable")) {
        cursorStateRef.current.active = false;
        setCursorVisible(false);
      }
    };
    const handleBlur = () => {
      cursorStateRef.current.active = false;
      setCursorVisible(false);
    };
    window.addEventListener("scroll", hideIfOutside, { passive: true });
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("scroll", hideIfOutside);
      window.removeEventListener("blur", handleBlur);
    };
  }, [cursorVisible]);

  const handleCaseStudyMouseEnter = (e) => {
    if (
      typeof window !== "undefined" &&
      !window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    const state = cursorStateRef.current;
    state.tx = e.clientX;
    state.ty = e.clientY;
    if (!state.active) {
      state.cx = e.clientX;
      state.cy = e.clientY;
      if (cursorPosRef.current) {
        cursorPosRef.current.style.transform = `translate3d(${state.cx.toFixed(1)}px, ${state.cy.toFixed(1)}px, 0)`;
      }
    }
    state.active = true;
    setCursorVisible(true);
    startCursorLoop();
  };

  const handleCaseStudyMouseMove = (e) => {
    const state = cursorStateRef.current;
    if (!state.active) {
      handleCaseStudyMouseEnter(e);
      return;
    }
    state.tx = e.clientX;
    state.ty = e.clientY;
    startCursorLoop();
  };

  const handleCaseStudyMouseLeave = () => {
    cursorStateRef.current.active = false;
    setCursorVisible(false);
  };

  const triggerCursorClick = useCallback(() => {
    if (cursorPulseTimerRef.current) {
      clearTimeout(cursorPulseTimerRef.current);
    }
    setCursorClicking(false);
    window.requestAnimationFrame(() => {
      setCursorClicking(true);
    });
    cursorPulseTimerRef.current = setTimeout(() => {
      setCursorClicking(false);
    }, 340);
  }, []);

  // Filter only active case studies (active !== false)
  const activeCaseStudies = useMemo(() => {
    return (initialStudies || []).filter((s) => s.active !== false);
  }, [initialStudies]);

  // Construct dynamic panels definition list:
  // 1: Cover
  // 2..(1 + M): Active Case Studies
  // (2 + M): Other Design Works (Archive)
  // (3 + M): About
  // (4 + M): Experience
  // (5 + M): Contact
  const dynamicPanels = useMemo(() => {
    const panels = [];

    // Panel 1: Cover
    panels.push({
      type: "cover",
    });

    // Active Case Studies
    activeCaseStudies.forEach((study) => {
      panels.push({
        type: "case-study",
        study,
      });
    });

    // Archive / Other Design Works
    panels.push({
      type: "archive",
    });

    // About
    panels.push({
      type: "about",
    });

    // Experience
    panels.push({
      type: "experience",
    });

    // Contact
    panels.push({
      type: "contact",
    });

    return panels;
  }, [activeCaseStudies]);

  const totalPanels = dynamicPanels.length; // Dynamic N
  const totalPanelsRef = useRef(totalPanels);
  totalPanelsRef.current = totalPanels;

  // Scroll progress through scroll track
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

  const copyResetTimerRef = useRef(null);

  const handleCopy = () => {
    if (!mailRef.current) return;
    const text = mailRef.current.textContent?.trim() || "";
    const done = () => {
      setCopyNote("Copied.");
      if (copyResetTimerRef.current) clearTimeout(copyResetTimerRef.current);
      copyResetTimerRef.current = setTimeout(() => setCopyNote(""), 2500);
    };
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
    return () => {
      if (copyResetTimerRef.current) clearTimeout(copyResetTimerRef.current);
    };
  }, []);

  const getDimensions = useCallback(() => {
    if (typeof window === "undefined") {
      return { vw: 1200, vh: 800, pw: 375, ph: 500, isMobile: false };
    }
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isMobile = vw <= 768;

    let pw = 300;
    let ph = 400;

    if (isMobile) {
      // Mobile vertical fold: width takes up to 86% of vw, height strictly 4:3
      pw = Math.min(vw * 0.86, 440);
      ph = Math.round(pw * (4 / 3));

      // Guard against card height overflowing screen: leave ample room for header and bottom signifier
      const maxPh = Math.round(vh * 0.64);
      if (ph > maxPh) {
        ph = maxPh;
        pw = Math.round(ph * 0.75);
      }
    } else {
      const isTablet = vw <= 1080 || (vh > vw && vw <= 1200);

      if (isTablet) {
        // Tablet: larger card while keeping 3:4 ratio
        ph = clamp(vh * 0.68, 520, 780);
        pw = Math.round(ph * 0.75);

        // Limit width to 48% vw so adjacent panels remain nicely visible
        if (pw > vw * 0.48) {
          pw = Math.round(vw * 0.46);
          ph = Math.round(pw * (4 / 3));
        }
      } else {
        // Desktop horizontal fold: cards always maintain 3:4 aspect ratio (width:height = 3:4)
        // Increased card size limits for a more prominent, readable presentation
        let maxCardWidth = vw * 0.38;
        if (vw >= 1600) {
          maxCardWidth = clamp(vw * 0.35, 460, 580);
        } else if (vw >= 1440) {
          maxCardWidth = clamp(vw * 0.34, 420, 540);
        } else if (vw >= 1100) {
          maxCardWidth = clamp(vw * 0.34, 380, 480);
        } else {
          maxCardWidth = clamp(vw * 0.38, 340, 440);
        }

        // Height based on available viewport height (up to 85% vh, clamp between 580px - 820px)
        ph = clamp(vh * 0.84, 580, 820);
        pw = Math.round(ph * 0.75);

        // Constrain width and recompute height to strictly preserve 3:4
        if (pw > maxCardWidth) {
          pw = Math.round(maxCardWidth);
          ph = Math.round(pw * (4 / 3));
        }

        // Guard if resulting ph exceeds 86% of viewport height
        if (ph > vh * 0.86) {
          ph = Math.round(vh * 0.86);
          pw = Math.round(ph * 0.75);
        }
      }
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
      const N = totalPanelsRef.current || 9;
      const numHinges = N - 1;

      let rootPos = 0;
      let activeIdx = 0;

      // --- PHASE 1: SEQUENTIAL ACCORDION UNPEELING (s <= P_UNFOLD_END) ---
      const unfoldProgress = clamp(s / P_UNFOLD_END, 0, 1);
      const rotZ = -2 * (1 - ease(unfoldProgress));

      if (!reduce) {
        if (isMobile) {
          const tilt = Math.sin(unfoldProgress * Math.PI);
          scene.style.transform = `rotateX(${(5 * tilt).toFixed(2)}deg) rotateZ(${rotZ.toFixed(3)}deg)`;
        } else {
          const tilt = Math.sin(unfoldProgress * Math.PI);
          scene.style.transform = `rotateX(${(3.5 * tilt).toFixed(2)}deg) rotateY(${(-7 * tilt).toFixed(2)}deg) rotateZ(${rotZ.toFixed(3)}deg)`;
        }
      } else {
        scene.style.transform = "";
      }

      // Compute and apply angles to each nested hinge node
      const hingeDur = Math.max(0.08, 0.42 / numHinges);
      const hingeStep = Math.max(0.02, (0.42 - hingeDur) / Math.max(1, numHinges - 1));

      for (let h = 0; h < numHinges; h++) {
        const node = hinges[h];
        if (!node) continue;

        const startH = h * hingeStep;
        const endH = startH + hingeDur;

        let foldFraction = 1.0;
        if (s >= endH) {
          foldFraction = 0.0;
        } else if (s > startH) {
          foldFraction = 1.0 - ease((s - startH) / hingeDur);
        } else {
          foldFraction = 1.0;
        }

        const sign = h % 2 === 0 ? -1 : 1;
        const deg = sign * foldFraction * 180;

        const zLayerOffset = -((h + 1) * foldFraction * (isMobile ? 2.0 : 3.0)).toFixed(2);

        if (isMobile) {
          node.style.transform = `translate3d(0,0,${zLayerOffset}px) rotateX(${deg.toFixed(3)}deg)`;
        } else {
          node.style.transform = `translate3d(0,0,${zLayerOffset}px) rotateY(${deg.toFixed(3)}deg)`;
        }

        const occlusion = (foldFraction * 0.85).toFixed(3);
        node.style.setProperty("--crease-opacity", occlusion);
      }

      // --- DYNAMIC STRICT INVERTED Z-INDEX, POINTER EVENTS, AND CULLING ---
      const baseZ = isMobile ? 50 : 100;

      cards.forEach((card, idx) => {
        if (!card) return;

        if (idx === 0) {
          card.style.zIndex = `${baseZ}`;
          card.style.pointerEvents = "auto";
          card.style.visibility = "visible";
        } else {
          const h = idx - 1;
          const startH = h * hingeStep;
          const endH = startH + hingeDur;
          const foldFraction =
            s >= endH ? 0.0 : s > startH ? 1.0 - ease((s - startH) / hingeDur) : 1.0;

          card.style.zIndex = `${baseZ - idx}`;

          if (s <= 0.01 || foldFraction > 0.95) {
            card.style.pointerEvents = "none";
            card.style.visibility = "hidden";
          } else {
            card.style.pointerEvents = "auto";
            card.style.visibility = "visible";
          }
        }
      });

      // --- PHASE 2: CENTERING & HORIZONTAL SHOWCASE PANNING ---
      if (isMobile) {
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
        activeIdxRef.current = activeIdx;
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
  }, [springProgress, getDimensions, totalPanels]);

  // Overall page scroll progress ratio (updates SVG strokeDashoffset directly to avoid React re-renders)
  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const docHeight = document.documentElement.scrollHeight - window.innerHeight;
          const ratio = docHeight > 0 ? clamp(window.scrollY / docHeight, 0, 1) : 0;
          const pct = Math.round(ratio * 100);
          if (zigzagActiveRef.current) {
            zigzagActiveRef.current.setAttribute(
              "stroke-dashoffset",
              String(100 - Math.max(8, pct))
            );
          }
          if (scrollSignifierRef.current) {
            scrollSignifierRef.current.setAttribute("aria-label", `Scroll progress: ${pct}%`);
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Click on any panel
  const handlePanelClick = (idx) => {
    const panel = dynamicPanels[idx];
    if (panel?.type === "case-study") {
      // If the case study is set to non-clickable, do not navigate to its detail page
      if (panel.study.clickable === false) {
        return;
      }
      triggerCursorClick();
      if (activeIdxRef.current === idx) {
        if (navTimerRef.current) clearTimeout(navTimerRef.current);
        navTimerRef.current = setTimeout(() => {
          router.push(`/case-study/${panel.study.slug}`);
        }, 240);
        return;
      }
    }

    if (!containerRef.current) return;
    const N = totalPanels;
    const targetP = idx === 0 ? 0 : P_UNFOLD_END + (idx / Math.max(1, N - 1)) * (1 - P_UNFOLD_END);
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
      case "work": {
        // First case study panel (or archive if none)
        const firstWorkIdx = dynamicPanels.findIndex((p) => p.type === "case-study");
        handlePanelClick(firstWorkIdx !== -1 ? firstWorkIdx : 1);
        break;
      }
      case "archive": {
        const archiveIdx = dynamicPanels.findIndex((p) => p.type === "archive");
        handlePanelClick(archiveIdx !== -1 ? archiveIdx : 1);
        break;
      }
      case "about": {
        const aboutIdx = dynamicPanels.findIndex((p) => p.type === "about");
        handlePanelClick(aboutIdx !== -1 ? aboutIdx : 2);
        break;
      }
      case "contact": {
        const contactIdx = dynamicPanels.findIndex((p) => p.type === "contact");
        handlePanelClick(contactIdx !== -1 ? contactIdx : totalPanels - 1);
        break;
      }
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
      const N = totalPanels;

      if (k === "ArrowRight" || k === "ArrowDown" || k === "PageDown") {
        e.preventDefault();
        let nextP = 1;
        for (let i = 0; i < N; i++) {
          const pI = i === 0 ? 0 : P_UNFOLD_END + (i / Math.max(1, N - 1)) * (1 - P_UNFOLD_END);
          if (pI > currentP + 0.02) {
            nextP = pI;
            break;
          }
        }
        window.scrollTo({ top: nextP * maxScroll, behavior: "smooth" });
      } else if (k === "ArrowLeft" || k === "ArrowUp" || k === "PageUp") {
        e.preventDefault();
        let prevP = 0;
        for (let i = N - 1; i >= 0; i--) {
          const pI = i === 0 ? 0 : P_UNFOLD_END + (i / Math.max(1, N - 1)) * (1 - P_UNFOLD_END);
          if (pI < currentP - 0.02) {
            prevP = pI;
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
  }, [springProgress, totalPanels]);

  // Helper function to render panel content by index
  const renderPanelCard = (panelIdx) => {
    const panel = dynamicPanels[panelIdx];
    if (!panel) return null;

    if (panel.type === "cover") {
      return (
        <article
          className="panel-card blue cover active"
          ref={(el) => (cardsRef.current[panelIdx] = el)}
          aria-label="Cover"
          onClick={() => handlePanelClick(panelIdx)}
        >
          <div className="inner cover-inner">
            <div
              className="cover-band"
              aria-hidden="true"
              onMouseMove={handleBandMouseMove}
              onMouseLeave={handleBandMouseLeave}
              onClick={(e) => e.stopPropagation()}
            >
              <svg
                className="cover-band-svg"
                viewBox="0 0 52 400"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="coverBandGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#d95814" />
                    <stop offset="22%" stopColor="#ff7d2c" />
                    <stop offset="50%" stopColor="#ff964f" />
                    <stop offset="80%" stopColor="#f56c1b" />
                    <stop offset="100%" stopColor="#c2480b" />
                  </linearGradient>
                </defs>
                <path
                  ref={bandPathRef}
                  d={buildBandPath(0, 200)}
                  fill="url(#coverBandGrad)"
                />
              </svg>
            </div>
            <div className="cover-header">
              <h1>Karenina</h1>
              <p className="sub">
                Jakarta-based product designer. My work focuses on strategic and behavior design.
              </p>
            </div>
            <div className="cover-image-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/hero-image.gif"
                alt="Hero animation for Karenina"
                className="cover-image"
                fetchPriority="high"
                decoding="async"
              />
            </div>
          </div>
        </article>
      );
    }

    if (panel.type === "case-study") {
      const study = panel.study;
      const isTint = panelIdx % 2 === 1;
      const tags = study.overline?.split("·").map((t) => t.trim()) || ["Case Study"];
      const isClickable = study.clickable !== false;

      return (
        <article
          className={`panel-card case-study-card ${isTint ? "tint" : ""} ${isClickable ? "case-study-card--clickable" : "cursor-default"
            }`}
          ref={(el) => (cardsRef.current[panelIdx] = el)}
          aria-label={study.title}
          onClick={() => handlePanelClick(panelIdx)}
          onMouseEnter={isClickable ? handleCaseStudyMouseEnter : undefined}
          onMouseMove={isClickable ? handleCaseStudyMouseMove : undefined}
          onMouseLeave={isClickable ? handleCaseStudyMouseLeave : undefined}
        >
          <div className="inner case-study-inner">
            <div className="case-study-header">
              <div className="tags">
                {tags.map((tag, i) => (
                  <span key={i}>({tag})</span>
                ))}
              </div>
              <h2>{study.title}</h2>
              <p className="muted">{study.summary?.trim() || study.title}</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={study.thumbnailUrl}
              alt={study.title}
              className="case-study-image"
              decoding="async"
            />
          </div>
        </article>
      );
    }

    if (panel.type === "archive") {
      return (
        <article
          className="panel-card"
          ref={(el) => (cardsRef.current[panelIdx] = el)}
          aria-label="Other Design Works"
          onClick={() => handlePanelClick(panelIdx)}
        >
          <div className="inner works-archive-inner">
            <span className="eyebrow">Archive</span>
            <div className="works-archive-container">
              <div className="works-archive-header">
                <div className="col-date">YEAR</div>
                <div className="col-name">NAME</div>
                <div className="col-cat">CATEGORY</div>
              </div>

              <div className="works-archive-list">
                {[
                  { date: "2026", name: "Temu Karsa", cat: "Legal Consultant", href: "https://www.temukarsa.com/" },
                  { date: "2025", name: "Jarit", cat: "Fashion", href: "#" },
                  { date: "2025", name: "Karacitra Indonesia", cat: "Cultural Publishing", href: "https://www.karacitra.id/" },
                  { date: "2024", name: "Ros Pesona Alam", cat: "Landscaping Service", href: "https://www.rospesonaalam.co.id/" },
                  { date: "2024", name: "Sericomplongan", cat: "Culture Documentary", href: "#" },
                  { date: "2024", name: "Emteka", cat: "Educational Technology", href: "https://www.emteka.id/" },
                  { date: "2022", name: "Narasi Academy", cat: "News & Media", href: "https://narasi.tv/academy" },
                ].map((item, idx) => (
                  <a
                    key={idx}
                    href={item.href}
                    target={item.href && item.href !== "#" ? "_blank" : undefined}
                    rel={item.href && item.href !== "#" ? "noopener noreferrer" : undefined}
                    className="works-archive-row"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!item.href || item.href === "#") {
                        e.preventDefault();
                      }
                    }}
                  >
                    <span className="col-date">{item.date}</span>
                    <span className="col-name">{item.name}</span>
                    <span className="col-cat">{item.cat}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </article>
      );
    }

    if (panel.type === "about") {
      return (
        <article
          className="panel-card about-card"
          ref={(el) => (cardsRef.current[panelIdx] = el)}
          aria-label="About"
          onClick={() => handlePanelClick(panelIdx)}
        >
          <div className="about-hero">
            <h2>“What if we tried something different?”</h2>
            <p className="lede">
              It’s the question I’ve kept asking myself throughout five years of designing.
            </p>
          </div>

          <div className="about-bottom-stack">
            <div className="brands-marquee-wrap">
              <span className="brands-marquee-label">Clients & Brands</span>
              <div className="brands-marquee" aria-label="Brand partners carousel">
                <div className="brands-track">
                  {[
                    "01.png", "02.png", "03.png", "04.png", "05.png",
                    "07.png", "08.png", "09.png", "11.png", "12.png",
                    "13.png", "14.png", "15.png", "16.png", "17.png"
                  ].concat([
                    "01.png", "02.png", "03.png", "04.png", "05.png",
                    "07.png", "08.png", "09.png", "11.png", "12.png",
                    "13.png", "14.png", "15.png", "16.png", "17.png"
                  ]).map((file, i) => (
                    <div key={i} className="brand-logo-item">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`/brands/${file}`}
                        alt={`Client brand ${file.replace('.png', '')}`}
                        className="brand-logo-img"
                        decoding="async"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </article>
      );
    }

    if (panel.type === "experience") {
      return (
        <article
          className="panel-card tint"
          ref={(el) => (cardsRef.current[panelIdx] = el)}
          aria-label="Work Experience"
          onClick={() => handlePanelClick(panelIdx)}
        >
          <div className="inner">
            <span className="eyebrow">Experience</span>
            <ol className="exp-list">
              <li className="exp-item">
                <div className="exp-role">
                  <b>Sr. UX & Motion Designer</b>
                  <small>BusyPeople LLC · WA, Seattle</small>
                </div>
                <em className="exp-date">2024 – Now</em>
              </li>
              <li className="exp-item">
                <div className="exp-role">
                  <b>Technical Writer</b>
                  <small>Perum Peruri · Jakarta</small>
                </div>
                <em className="exp-date">2025 – 2026</em>
              </li>
              <li className="exp-item">
                <div className="exp-role">
                  <b>UI/UX Designer</b>
                  <small>Telkom Indonesia · Jakarta</small>
                </div>
                <em className="exp-date">2022 – 2023</em>
              </li>
              <li className="exp-item">
                <div className="exp-role">
                  <b>UI/UX Designer</b>
                  <small>Narasi TV · Jakarta</small>
                </div>
                <em className="exp-date">2021</em>
              </li>
              <li className="exp-item">
                <div className="exp-role">
                  <b>UI/UX Designer</b>
                  <small>Weekend Inc · Jakarta</small>
                </div>
                <em className="exp-date">2021</em>
              </li>
            </ol>

            <div className="exp-interest">
              <span className="exp-interest-label">Interest:</span>
              <span className="exp-interest-text">
                Books (Design &amp; Islamic Philosophy), Gastronomy (Asian Cuisine), Technology
              </span>
            </div>
          </div>
        </article>
      );
    }

    if (panel.type === "contact") {
      return (
        <article
          className="panel-card blue contact-panel"
          ref={(el) => (cardsRef.current[panelIdx] = el)}
          aria-label="Contact"
          onClick={() => handlePanelClick(panelIdx)}
        >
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
              {[
                {
                  label: "Medium",
                  href: "https://medium.com/@kareninaaas",
                  path: "M13.54 12a6.8 6.8 0 0 1-6.77 6.82A6.8 6.8 0 0 1 0 12a6.8 6.8 0 0 1 6.77-6.82A6.8 6.8 0 0 1 13.54 12zm7.42 0c0 3.54-1.51 6.42-3.38 6.42-1.87 0-3.39-2.88-3.39-6.42s1.52-6.42 3.39-6.42 3.38 2.88 3.38 6.42M24 12c0 3.17-.53 5.75-1.19 5.75-.66 0-1.19-2.58-1.19-5.75s.53-5.75 1.19-5.75C23.47 6.25 24 8.83 24 12z",
                },
                {
                  label: "Behance",
                  href: "https://www.behance.net/kareninasp",
                  fillRule: "evenodd",
                  path: "M12 0a12 12 0 1 0 0 24 12 12 0 0 0 0-24zM5.6 8.1h3.6c1.55 0 2.45.68 2.45 1.95 0 .82-.42 1.42-1.12 1.72.92.3 1.42 1.02 1.42 1.98 0 1.4-1.08 2.15-2.8 2.15H5.6V8.1zm1.65 1.3v1.95h1.85c.68 0 1.08-.32 1.08-.97 0-.65-.4-.98-1.08-.98H7.25zm0 3.15v2.05h2.05c.72 0 1.15-.35 1.15-1.02 0-.68-.43-1.03-1.15-1.03H7.25zm6.6-4.5h3.2v.95h-3.2v-.95zm1.6 1.8c1.78 0 2.92 1.18 2.92 3.1 0 .14 0 .28-.02.4h-4.2c.08.88.62 1.42 1.45 1.42.6 0 1.02-.26 1.24-.7h1.42c-.34 1.18-1.35 1.88-2.72 1.88-1.85 0-3.04-1.22-3.04-3.05 0-1.82 1.22-3.05 2.95-3.05zm-1.3 2.4h2.6c-.08-.72-.56-1.2-1.28-1.2-.74 0-1.22.46-1.32 1.2z",
                },
                {
                  label: "LinkedIn",
                  href: "https://www.linkedin.com/in/karenina-santikaputri/",
                  path: "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z",
                },
              ].map(({ label, href, path, fillRule }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="contact-social-link"
                  onClick={(e) => e.stopPropagation()}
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
        </article>
      );
    }

    return null;
  };

  // Recursive accordion chain renderer: panel 1 wraps node 1 which contains panel 2 and node 2, etc.
  const renderAccordionHinges = (currentHingeIdx) => {
    if (currentHingeIdx >= totalPanels - 1) return null;

    const panelIdx = currentHingeIdx + 1;

    return (
      <div
        className="panel-node"
        ref={(el) => (hingeNodesRef.current[currentHingeIdx] = el)}
      >
        {renderPanelCard(panelIdx)}
        {renderAccordionHinges(currentHingeIdx + 1)}
      </div>
    );
  };

  return (
    <>
      {/* Asset-aware fullscreen Preloader */}
      {isLoading && (
        <Preloader
          isReady={assetsReady}
          assetProgress={assetProgress}
          minDurationMs={500}
          onComplete={() => setIsLoading(false)}
        />
      )}

      {/* Minimalist Split Navigation Bar */}
      <Navbar onNavigate={handleNavAction} />

      {/* Fixed full-viewport sky backdrop so gradient + noise always cover behind cards and scroll signifier */}
      <div className="sky-backdrop" aria-hidden="true" />

      {/* Calibrated scroll container with touch-action: pan-y and responsive height */}
      <div ref={containerRef} className="scroll-track">
        <main
          className="stage"
          ref={stageRef}
          tabIndex={0}
          aria-label={`${totalPanels}-panel leporello zine. Scroll to unfold it.`}
        >
          <div className="scene" ref={sceneRef}>
            <div className="zine" ref={zineRef}>
              {/* Panel 1 (Root Cover) */}
              <div className="panel-root">
                {renderPanelCard(0)}

                {/* Recursive hinge nodes (Panels 2 through N) */}
                {renderAccordionHinges(0)}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Clean Bottom Text Signifier with Zig-Zag Scroll Progress Indicator */}
      <div ref={scrollSignifierRef} className="scroll-signifier" aria-label="Scroll progress: 0%">
        <span className="scroll-signifier-text">Scroll down</span>
        <div className="scroll-zigzag-wrap">
          {/* Background subtle zig-zag path */}
          <svg
            className="scroll-zigzag-svg"
            viewBox="0 0 64 12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path
              d="M2 10 L10 2 L18 10 L26 2 L34 10 L42 2 L50 10 L58 2 L62 6"
              className="scroll-zigzag-bg"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Active zig-zag progress stroke filled via strokeDashoffset */}
            <path
              ref={zigzagActiveRef}
              d="M2 10 L10 2 L18 10 L26 2 L34 10 L42 2 L50 10 L58 2 L62 6"
              className="scroll-zigzag-active"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength="100"
              strokeDasharray="100"
              strokeDashoffset={92}
            />
          </svg>
        </div>
      </div>
      {/* Custom circular "CLICK ME" cursor for clickable case studies */}
      <div ref={cursorPosRef} className="case-cursor-pos" aria-hidden="true">
        <div
          className={`case-cursor-circle ${cursorVisible ? "is-visible" : ""} ${cursorClicking ? "is-clicking" : ""
            }`}
        >
          <span>CLICK</span>
          <span>ME</span>
        </div>
      </div>
    </>
  );
}

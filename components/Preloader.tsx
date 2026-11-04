"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface PreloaderProps {
  onComplete?: () => void;
}

export default function Preloader({ onComplete }: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [isDone, setIsDone] = useState(false);

  useEffect(() => {
    // Lock body scroll while preloader is active
    document.body.classList.add("no-scroll");

    // Total duration calibrated for 1.5 seconds (1500ms)
    // 50 ticks * 30ms = 1500ms
    const totalTicks = 50;
    let currentTick = 0;

    const interval = setInterval(() => {
      currentTick += 1;
      const linearP = (currentTick / totalTicks) * 100;
      const eased = Math.min(100, Math.round(linearP));

      setProgress(eased);

      if (currentTick >= totalTicks) {
        clearInterval(interval);
      }
    }, 30);

    return () => {
      clearInterval(interval);
      document.body.classList.remove("no-scroll");
    };
  }, []);

  useEffect(() => {
    if (progress === 100) {
      // Short delay before exit curtain lifts
      const timer = setTimeout(() => {
        setIsDone(true);
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [progress]);

  // Calculate dynamic diagonal fill polygon based on progress percentage
  const getDiagonalClipPath = (val: number) => {
    const p = val / 100;
    const leftY = Math.max(0, 100 - p * 115);
    const rightY = Math.max(0, 100 - p * 85);
    return `polygon(0% ${leftY}%, 100% ${rightY}%, 100% 100%, 0% 100%)`;
  };

  return (
    <AnimatePresence
      onExitComplete={() => {
        document.body.classList.remove("no-scroll");
        if (onComplete) onComplete();
      }}
    >
      {!isDone && (
        <motion.div
          key="diagonal-preloader"
          className="fixed inset-0 z-[9999] overflow-hidden font-mono select-none"
          initial={{ opacity: 1 }}
          exit={{
            clipPath: [
              "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
              "polygon(0 0, 100% 0, 100% 0%, 0 0%)",
            ],
            transition: {
              duration: 0.85,
              ease: [0.76, 0, 0.24, 1], // Smooth curtain wipe
            },
          }}
        >
          {/* Base Layer: Pure Deep Black */}
          <div className="absolute inset-0 bg-[#0A0A0A]">
            {/* Inactive Ghost Counter di Background */}
            <div className="absolute right-6 bottom-4 sm:right-10 sm:bottom-6 pointer-events-none">
              <span className="font-mono text-[14vw] font-black leading-none text-white/5 tracking-tighter">
                {String(progress).padStart(3, "0")}%
              </span>
            </div>
          </div>

          {/* Dynamic Diagonal Layer: Sunset Golden-Orange Gradient (Matahari Sore) */}
          <div
            className="absolute inset-0 bg-gradient-to-tr from-[#FF5E00] via-[#FF8A00] to-[#FFDE00] transition-[clip-path] duration-150 ease-out"
            style={{
              clipPath: getDiagonalClipPath(progress),
            }}
          >
            {/* Active Counter with inverted interplay against sunset gradient */}
            <div className="absolute right-6 bottom-4 sm:right-10 sm:bottom-6 pointer-events-none">
              <span className="font-mono text-[14vw] font-black leading-none text-neutral-950 tracking-tighter">
                {String(progress).padStart(3, "0")}%
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

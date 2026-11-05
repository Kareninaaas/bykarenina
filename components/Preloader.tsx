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
    // Lock scroll to prevent layout jump while loading
    document.body.classList.add("no-scroll");

    // Total duration calibrated for ~1100ms
    const totalTicks = 35;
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
      const timer = setTimeout(() => {
        setIsDone(true);
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [progress]);

  return (
    <AnimatePresence
      onExitComplete={() => {
        document.body.classList.remove("no-scroll");
        if (onComplete) onComplete();
      }}
    >
      {!isDone && (
        <motion.div
          key="fullscreen-center-loader"
          className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#f4f4f4] select-none"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35, ease: "easeInOut" } }}
        >
          {/* Centered Small Loading Bar Container */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative h-[3px] w-48 sm:w-56 overflow-hidden rounded-full bg-black/10">
              <motion.div
                className="h-full rounded-full bg-neutral-900"
                style={{ width: `${progress}%` }}
                transition={{ ease: "easeOut" }}
              />
            </div>
            {/* Subtle percentage counter */}
            <span className="font-mono text-[10px] tracking-wider text-neutral-400">
              {progress}%
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

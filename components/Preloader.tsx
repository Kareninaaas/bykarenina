"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface PreloaderProps {
  onComplete?: () => void;
  /** When defined, the preloader waits until both isReady and minDurationMs are satisfied. */
  isReady?: boolean;
  /** Optional 0-100 loading progress reported by the caller. */
  assetProgress?: number;
  /** Minimum display time in ms when controlled via isReady. */
  minDurationMs?: number;
}

export default function Preloader({
  onComplete,
  isReady,
  assetProgress = 0,
  minDurationMs = 350,
}: PreloaderProps) {
  const [progress, setProgress] = useState(0);
  const [isDone, setIsDone] = useState(false);

  const isControlled = isReady !== undefined;
  const readyRef = useRef(isReady);
  readyRef.current = isReady;
  const assetProgressRef = useRef(assetProgress);
  assetProgressRef.current = assetProgress;

  useEffect(() => {
    // Lock scroll to prevent layout jump while loading
    document.body.classList.add("no-scroll");

    if (isControlled) {
      let minElapsed = false;
      const minTimer = setTimeout(() => {
        minElapsed = true;
      }, minDurationMs);

      let current = 0;
      const interval = setInterval(() => {
        if (readyRef.current && minElapsed) {
          current = 100;
          setProgress(100);
          clearInterval(interval);
          return;
        }

        const step = current < 65 ? 3 : Math.max(0.25, (92 - current) * 0.06);
        const reported = Math.min(92, Math.max(0, assetProgressRef.current));
        current = Math.min(92, Math.max(current + step, reported));
        setProgress(Math.round(current));
      }, 30);

      return () => {
        clearTimeout(minTimer);
        clearInterval(interval);
        document.body.classList.remove("no-scroll");
      };
    }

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
  }, [isControlled, minDurationMs]);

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

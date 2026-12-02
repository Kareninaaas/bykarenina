"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Preloader from "@/components/Preloader";
import { observeAssetsReady } from "@/lib/preload-assets";

interface CaseStudyPreloaderShellProps {
  children: ReactNode;
}

export default function CaseStudyPreloaderShell({
  children,
}: CaseStudyPreloaderShellProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [assetProgress, setAssetProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [isPreloaderComplete, setIsPreloaderComplete] = useState(false);

  useEffect(() => {
    return observeAssetsReady({
      root: containerRef.current,
      timeoutMs: 8000,
      onProgress: setAssetProgress,
      onReady: () => setAssetsReady(true),
    });
  }, []);

  return (
    <div ref={containerRef}>
      {!isPreloaderComplete && (
        <Preloader
          isReady={assetsReady}
          assetProgress={assetProgress}
          minDurationMs={350}
          onComplete={() => setIsPreloaderComplete(true)}
        />
      )}
      {children}
    </div>
  );
}

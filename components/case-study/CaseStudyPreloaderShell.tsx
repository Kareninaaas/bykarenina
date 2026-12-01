"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Preloader from "@/components/Preloader";

interface CaseStudyPreloaderShellProps {
  children: ReactNode;
}

const ASSET_TIMEOUT_MS = 8000;

export default function CaseStudyPreloaderShell({
  children,
}: CaseStudyPreloaderShellProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [assetProgress, setAssetProgress] = useState(0);
  const [assetsReady, setAssetsReady] = useState(false);
  const [isPreloaderComplete, setIsPreloaderComplete] = useState(false);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) {
      setAssetProgress(100);
      setAssetsReady(true);
      return;
    }

    let cancelled = false;
    const cleanups: Array<() => void> = [];

    const imgs = Array.from(root.querySelectorAll("img")).filter(
      (img) => img.loading !== "lazy"
    );
    const videos = Array.from(root.querySelectorAll("video"));
    const totalMedia = imgs.length + videos.length;

    let loadedMedia = 0;
    let mediaComplete = totalMedia === 0;
    let fontsComplete = false;

    const maybeFinish = () => {
      if (!cancelled && mediaComplete && fontsComplete) {
        setAssetProgress(100);
        setAssetsReady(true);
      }
    };

    const markMediaItemLoaded = () => {
      if (cancelled) return;
      loadedMedia += 1;
      if (totalMedia > 0) {
        setAssetProgress(Math.round((loadedMedia / totalMedia) * 100));
      }
      if (loadedMedia >= totalMedia) {
        mediaComplete = true;
        maybeFinish();
      }
    };

    const fontsPromise =
      typeof document !== "undefined" && document.fonts?.ready
        ? document.fonts.ready
        : Promise.resolve();

    fontsPromise.then(() => {
      if (!cancelled) {
        fontsComplete = true;
        maybeFinish();
      }
    });

    if (totalMedia === 0) {
      setAssetProgress(100);
    }

    imgs.forEach((img) => {
      const finishImg = () => {
        if (typeof img.decode === "function") {
          img.decode().catch(() => {}).finally(markMediaItemLoaded);
        } else {
          markMediaItemLoaded();
        }
      };

      if (img.complete) {
        finishImg();
      } else {
        const onLoad = () => finishImg();
        const onError = () => markMediaItemLoaded();
        img.addEventListener("load", onLoad, { once: true });
        img.addEventListener("error", onError, { once: true });
        cleanups.push(() => {
          img.removeEventListener("load", onLoad);
          img.removeEventListener("error", onError);
        });
      }
    });

    videos.forEach((video) => {
      if (video.readyState >= 2) {
        markMediaItemLoaded();
      } else {
        const onLoaded = () => markMediaItemLoaded();
        const onError = () => markMediaItemLoaded();
        video.addEventListener("loadeddata", onLoaded, { once: true });
        video.addEventListener("error", onError, { once: true });
        cleanups.push(() => {
          video.removeEventListener("loadeddata", onLoaded);
          video.removeEventListener("error", onError);
        });
      }
    });

    // Safety timeout so an unresponsive external asset never blocks the page indefinitely
    const safetyTimer = setTimeout(() => {
      if (!cancelled) {
        setAssetProgress(100);
        setAssetsReady(true);
      }
    }, ASSET_TIMEOUT_MS);

    return () => {
      cancelled = true;
      clearTimeout(safetyTimer);
      cleanups.forEach((fn) => fn());
    };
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

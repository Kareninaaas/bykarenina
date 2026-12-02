export interface ObserveAssetsOptions {
  root: HTMLElement | null;
  extraUrls?: string[];
  timeoutMs?: number;
  onProgress?: (pct: number) => void;
  onReady: () => void;
}

/**
 * Waits for all eager images, videos, CSS-referenced extra image URLs,
 * and webfonts inside `root` to finish loading and decoding before invoking `onReady`.
 */
export function observeAssetsReady({
  root,
  extraUrls = [],
  timeoutMs = 12000,
  onProgress,
  onReady,
}: ObserveAssetsOptions): () => void {
  if (!root) {
    onProgress?.(100);
    onReady();
    return () => {};
  }

  let cancelled = false;
  let finished = false;
  const cleanups: Array<() => void> = [];

  const imgs = Array.from(root.querySelectorAll("img")).filter(
    (img) => img.loading !== "lazy"
  );
  const videos = Array.from(root.querySelectorAll("video"));

  const existingSrcs = new Set(
    imgs
      .map((img) => img.getAttribute("src") || img.currentSrc || img.src)
      .filter(Boolean)
  );
  const uniqueExtraUrls = Array.from(new Set(extraUrls)).filter(
    (url) => url && !existingSrcs.has(url)
  );

  const totalMedia = imgs.length + videos.length + uniqueExtraUrls.length;
  let loadedMedia = 0;
  let mediaComplete = totalMedia === 0;
  let fontsComplete = false;

  const finishAll = () => {
    if (cancelled || finished) return;
    finished = true;
    onProgress?.(100);
    onReady();
  };

  const maybeFinish = () => {
    if (mediaComplete && fontsComplete) {
      finishAll();
    }
  };

  const markItemLoaded = () => {
    if (cancelled || finished) return;
    loadedMedia += 1;
    if (totalMedia > 0) {
      onProgress?.(Math.round((loadedMedia / totalMedia) * 100));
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
    onProgress?.(100);
  }

  const settleImage = (img: HTMLImageElement) => {
    if (typeof img.decode === "function") {
      img.decode().catch(() => {}).finally(markItemLoaded);
    } else {
      markItemLoaded();
    }
  };

  imgs.forEach((img) => {
    if (img.complete) {
      settleImage(img);
    } else {
      const onLoad = () => settleImage(img);
      const onError = () => markItemLoaded();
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
      markItemLoaded();
    } else {
      const onLoaded = () => markItemLoaded();
      const onError = () => markItemLoaded();
      video.addEventListener("loadeddata", onLoaded, { once: true });
      video.addEventListener("error", onError, { once: true });
      cleanups.push(() => {
        video.removeEventListener("loadeddata", onLoaded);
        video.removeEventListener("error", onError);
      });
    }
  });

  uniqueExtraUrls.forEach((url) => {
    const img = new Image();
    const onLoad = () => settleImage(img);
    const onError = () => markItemLoaded();
    img.addEventListener("load", onLoad, { once: true });
    img.addEventListener("error", onError, { once: true });
    img.src = url;
    cleanups.push(() => {
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onError);
    });
  });

  const safetyTimer = setTimeout(finishAll, timeoutMs);

  return () => {
    cancelled = true;
    clearTimeout(safetyTimer);
    cleanups.forEach((fn) => fn());
  };
}

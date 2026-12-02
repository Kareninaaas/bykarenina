"use client";

import { useEffect } from "react";
import { firebaseConfig } from "@/lib/firebase-config";

export default function FirebaseAnalytics() {
  useEffect(() => {
    let cancelled = false;

    const initAnalytics = async () => {
      try {
        const [{ getApp, getApps, initializeApp }, { getAnalytics, isSupported }] =
          await Promise.all([import("firebase/app"), import("firebase/analytics")]);

        if (cancelled) return;
        const supported = await isSupported();
        if (!supported || cancelled) return;

        const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
        getAnalytics(app);
      } catch {
        // Ignore analytics init failures (e.g. adblockers or unsupported browsers)
      }
    };

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(() => initAnalytics(), { timeout: 2500 });
      return () => {
        cancelled = true;
        window.cancelIdleCallback(id);
      };
    }

    const timer = setTimeout(initAnalytics, 1200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return null;
}

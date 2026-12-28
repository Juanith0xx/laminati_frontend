"use client";

import {
  lazy,
  Suspense,
  useEffect,
  useState,
} from "react";

const LazyAnalyticsTracker =
  lazy(() =>
    import(
      "@/components/analytics/AnalyticsTracker"
    )
  );

const LazyWhatsAppBubble =
  lazy(() =>
    import(
      "@/components/public/WhatsAppBubble"
    )
  );

const LazySiteFeedback =
  lazy(() =>
    import(
      "@/components/feedback/SiteFeedback"
    )
  );

const LazyGoogleAnalytics = lazy(() =>
  import("@next/third-parties/google").then(({ GoogleAnalytics }) => ({
    default: GoogleAnalytics,
  }))
);

const ANALYTICS_DELAY_MS = 700;
const EXTRAS_FALLBACK_DELAY_MS = 2200;

export default function DeferredGlobalExtras({ gaId }) {
  const [googleAnalyticsReady, setGoogleAnalyticsReady] = useState(false);
  const [
    analyticsReady,
    setAnalyticsReady,
  ] = useState(false);

  const [
    extrasReady,
    setExtrasReady,
  ] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idleId = null;
    let extrasTimer = null;

    const analyticsTimer =
      window.setTimeout(
        () => {
          if (!cancelled) {
            setAnalyticsReady(
              true
            );
          }
        },
        ANALYTICS_DELAY_MS
      );

    const showExtras =
      () => {
        if (!cancelled) {
          setExtrasReady(true);
        }
      };

    if (
      "requestIdleCallback" in
      window
    ) {
      idleId =
        window.requestIdleCallback(
          showExtras,
          {
            timeout:
              EXTRAS_FALLBACK_DELAY_MS,
          }
        );
    } else {
      extrasTimer =
        window.setTimeout(
          showExtras,
          EXTRAS_FALLBACK_DELAY_MS
        );
    }

    return () => {
      cancelled = true;

      window.clearTimeout(
        analyticsTimer
      );

      if (extrasTimer) {
        window.clearTimeout(
          extrasTimer
        );
      }

      if (
        idleId !== null &&
        "cancelIdleCallback" in
          window
      ) {
        window.cancelIdleCallback(
          idleId
        );
      }
    };
  }, []);

  useEffect(() => {
    if (!gaId) return;
    let idleId;
    let timer;
    const start = () => {
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(() => setGoogleAnalyticsReady(true), { timeout: 2000 });
      } else {
        timer = window.setTimeout(() => setGoogleAnalyticsReady(true), 500);
      }
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });

    return () => {
      window.removeEventListener("load", start);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      window.clearTimeout(timer);
    };
  }, [gaId]);

  return (
    <>
      {gaId && googleAnalyticsReady && (
        <Suspense fallback={null}><LazyGoogleAnalytics gaId={gaId} /></Suspense>
      )}

      {analyticsReady ? (
        <Suspense fallback={null}>
          <LazyAnalyticsTracker />
        </Suspense>
      ) : null}

      {extrasReady ? (
        <Suspense fallback={null}>
          <LazyWhatsAppBubble />
          <LazySiteFeedback />
        </Suspense>
      ) : null}
    </>
  );
}

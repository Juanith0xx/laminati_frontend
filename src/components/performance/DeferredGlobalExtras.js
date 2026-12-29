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
    // Keep the external tag off the initial render path. Passive visits
    // still load it even when the visitor never interacts.
    const events = ["pointerdown", "keydown", "scroll"];
    const cleanup = () => {
      window.clearTimeout(timer);
      events.forEach(event => window.removeEventListener(event, start));
    };
    function start() {
      cleanup();
      setGoogleAnalyticsReady(true);
    }
    const timer = window.setTimeout(start, 3000);
    events.forEach(event => window.addEventListener(event, start, { passive: true }));
    return cleanup;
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

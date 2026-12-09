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

const ANALYTICS_DELAY_MS = 700;
const EXTRAS_FALLBACK_DELAY_MS = 2200;

export default function DeferredGlobalExtras() {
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

  return (
    <>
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

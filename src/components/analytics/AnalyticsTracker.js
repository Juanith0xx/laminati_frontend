"use client";

import {
  useEffect,
} from "react";

import {
  usePathname,
  useSearchParams,
} from "next/navigation";

import {
  trackEvent,
} from "@/services/analytics.service";

const PRESENCE_INTERVAL_MS =
  25_000;

const PRIVATE_PREFIXES = [
  "/admin",
  "/login",
  "/registro",
  "/mi-cuenta",
];

function shouldTrackPath(
  pathname
) {
  if (!pathname) {
    return false;
  }

  return !PRIVATE_PREFIXES.some(
    (prefix) =>
      pathname === prefix ||
      pathname.startsWith(
        `${prefix}/`
      )
  );
}

function getCollectionSlug(
  pathname,
  searchParams
) {
  const laminadosMatch =
    pathname.match(
      /^\/productos\/laminados\/([^/]+)\/?$/
    );

  if (
    laminadosMatch?.[1]
  ) {
    return decodeURIComponent(
      laminadosMatch[1]
    );
  }

  if (
    pathname ===
    "/productos/laminados"
  ) {
    return "laminados";
  }

  if (
    pathname ===
    "/productos/meg"
  ) {
    return "meg";
  }

  if (
    pathname ===
    "/productos/labgrade"
  ) {
    return "labgrade";
  }

  if (
    pathname ===
    "/productos"
  ) {
    const collection =
      searchParams.get(
        "collection"
      );

    if (collection) {
      return collection;
    }
  }

  return null;
}

export default function AnalyticsTracker() {
  const pathname =
    usePathname();

  const searchParams =
    useSearchParams();

  const queryString =
    searchParams.toString();

  useEffect(() => {
    // Filtra navegadores automatizados declarados; no sustituye la
    // protección de ingesta que se aplica en PostgreSQL.
    if (
      typeof navigator !== "undefined" &&
      navigator.webdriver === true
    ) {
      return;
    }

    if (
      !shouldTrackPath(
        pathname
      )
    ) {
      return;
    }

    const params =
      new URLSearchParams(
        queryString
      );

    const pagePath =
      queryString
        ? `${pathname}?${queryString}`
        : pathname;

    void trackEvent(
      "PAGE_VIEW",
      {
        page_path:
          pagePath,
      }
    );

    const collectionSlug =
      getCollectionSlug(
        pathname,
        params
      );

    if (
      collectionSlug
    ) {
      void trackEvent(
        "COLLECTION_VIEW",
        {
          page_path:
            pagePath,
          collection_slug:
            collectionSlug,
          metadata: {
            source:
              "catalog_route",
          },
        }
      );
    }
  }, [
    pathname,
    queryString,
  ]);

  useEffect(() => {
    if (
      typeof navigator !== "undefined" &&
      navigator.webdriver === true
    ) {
      return;
    }

    if (
      !shouldTrackPath(
        pathname
      )
    ) {
      return;
    }

    const pagePath =
      queryString
        ? `${pathname}?${queryString}`
        : pathname;

    const sendPresence =
      () => {
        if (
          typeof document !== "undefined" &&
          document.visibilityState !==
            "visible"
        ) {
          return;
        }

        void trackEvent(
          "PRESENCE",
          {
            page_path:
              pagePath,
          }
        );
      };

    // PAGE_VIEW ya actualiza last_seen_at al entrar o navegar.
    // El primer heartbeat se difiere para no añadir trabajo al render inicial.
    const intervalId =
      window.setInterval(
        sendPresence,
        PRESENCE_INTERVAL_MS
      );

    const handleVisibilityChange =
      () => {
        if (
          document.visibilityState ===
          "visible"
        ) {
          sendPresence();
        }
      };

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange
    );

    return () => {
      window.clearInterval(
        intervalId
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange
      );
    };
  }, [
    pathname,
    queryString,
  ]);

  return null;
}

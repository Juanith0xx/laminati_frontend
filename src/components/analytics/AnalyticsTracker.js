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


function getClientInfo() {
  if (typeof navigator === "undefined") {
    return {
      os_name: "unknown",
      browser_name: "unknown",
    };
  }

  const ua =
    navigator.userAgent || "";

  const platform =
    navigator.userAgentData?.platform ||
    navigator.platform ||
    "";

  let osName = "unknown";
  let browserName = "unknown";

  // iPadOS moderno puede anunciarse como macOS; maxTouchPoints permite
  // distinguirlo sin solicitar permisos adicionales.
  const isIPadOS =
    /iPad/i.test(ua) ||
    (/Macintosh|MacIntel/i.test(ua) &&
      Number(navigator.maxTouchPoints || 0) > 1);

  if (/iPhone/i.test(ua)) {
    osName = "iPhone";
  } else if (isIPadOS) {
    osName = "iPad";
  } else if (/Android/i.test(ua)) {
    osName = "Android";
  } else if (
    /Windows/i.test(ua) ||
    /Win/i.test(platform)
  ) {
    osName = "Windows";
  } else if (
    /CrOS/i.test(ua)
  ) {
    osName = "Chrome OS";
  } else if (
    /Mac OS X|Macintosh/i.test(ua) ||
    /Mac/i.test(platform)
  ) {
    osName = "macOS";
  } else if (
    /Linux/i.test(ua) ||
    /Linux/i.test(platform)
  ) {
    osName = "Linux";
  }

  // El orden importa: Edge, Opera y Samsung Internet incluyen tokens
  // Chromium/Chrome en su User-Agent.
  if (/EdgA?\/|EdgiOS\//i.test(ua)) {
    browserName = "Edge";
  } else if (/OPR\/|Opera Mini|Opera Mobi/i.test(ua)) {
    browserName = "Opera";
  } else if (/SamsungBrowser\//i.test(ua)) {
    browserName = "Samsung Internet";
  } else if (/FxiOS\/|Firefox\//i.test(ua)) {
    browserName = "Firefox";
  } else if (/CriOS\/|Chrome\//i.test(ua)) {
    browserName = "Chrome";
  } else if (/Safari\//i.test(ua)) {
    browserName = "Safari";
  }

  return {
    os_name: osName,
    browser_name: browserName,
  };
}

export default function AnalyticsTracker() {
  const pathname =
    usePathname();

  const searchParams =
    useSearchParams();

  const queryString =
    searchParams.toString();

  const clientInfo =
    getClientInfo();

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
        os_name:
          clientInfo.os_name,
        browser_name:
          clientInfo.browser_name,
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
            os_name:
              clientInfo.os_name,
            browser_name:
              clientInfo.browser_name,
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

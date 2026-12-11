"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Bar,
  BarChart,
  Line,
  LineChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  getAdminAnalyticsCollections,
  getAdminAnalyticsDevices,
  getAdminAnalyticsLocations,
  getAdminAnalyticsOverview,
  getAdminAnalyticsProducts,
  getAdminAnalyticsSearches,
  getAdminAnalyticsSources,
  getAdminAnalyticsVisitors,
  getAdminAnalyticsVisitorDetail,
  getAdminAnalyticsRealtime,
} from "@/services/adminAnalytics.service";

import FeedbackAnalyticsCard from "@/components/admin/analytics/FeedbackAnalyticsCard";

const PERIOD_OPTIONS = [
  { value: 1, label: "Hoy" },
  { value: 7, label: "7 días" },
  { value: 15, label: "15 días" },
  { value: 30, label: "30 días" },
];

const LAMINATI_CHART_COLORS = [
  "#7A1F8A",
  "#7FA341",
  "#E4AA25",
  "#55A9A3",
  "#C7423A",
  "#3B8EAD",
];

const DEVICE_COLORS = [
  LAMINATI_CHART_COLORS[0],
  LAMINATI_CHART_COLORS[3],
  LAMINATI_CHART_COLORS[2],
  LAMINATI_CHART_COLORS[5],
];

const compactNumber = new Intl.NumberFormat(
  "es-CL",
  {
    notation: "compact",
    maximumFractionDigits: 1,
  }
);

const regularNumber = new Intl.NumberFormat(
  "es-CL",
  {
    maximumFractionDigits: 0,
  }
);

const unwrap = (value) =>
  value?.data ?? value ?? {};

const toNumber = (value) => {
  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : 0;
};

const pick = (
  object,
  keys,
  fallback = null
) => {
  for (const key of keys) {
    const value =
      object?.[key];

    if (
      value !== undefined &&
      value !== null &&
      value !== ""
    ) {
      return value;
    }
  }

  return fallback;
};

const rowsFrom = (
  payload,
  keys = []
) => {
  const value =
    unwrap(payload);

  if (Array.isArray(value)) {
    return value;
  }

  for (const key of [
    ...keys,
    "items",
    "rows",
    "results",
  ]) {
    if (
      Array.isArray(
        value?.[key]
      )
    ) {
      return value[key];
    }
  }

  return [];
};

const formatMetric = (value) =>
  compactNumber.format(
    toNumber(value)
  );

const formatCount = (value) =>
  regularNumber.format(
    toNumber(value)
  );

const formatPercent = (
  value,
  digits = 1
) =>
  `${toNumber(value).toLocaleString(
    "es-CL",
    {
      minimumFractionDigits: 0,
      maximumFractionDigits:
        digits,
    }
  )}%`;

const safePercent = (
  numerator,
  denominator
) => {
  const base =
    toNumber(denominator);

  if (base <= 0) {
    return 0;
  }

  return (
    (toNumber(numerator) /
      base) *
    100
  );
};

const normalizeDateKey = (
  value
) => {
  if (!value) {
    return "";
  }

  const raw =
    String(value);

  const isoMatch =
    raw.match(
      /^\d{4}-\d{2}-\d{2}/
    );

  if (isoMatch) {
    return isoMatch[0];
  }

  const parsed =
    new Date(value);

  if (
    Number.isNaN(
      parsed.getTime()
    )
  ) {
    return raw;
  }

  const year =
    parsed.getFullYear();

  const month =
    String(
      parsed.getMonth() + 1
    ).padStart(2, "0");

  const day =
    String(
      parsed.getDate()
    ).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatDateLabel = (
  dateKey
) => {
  const parsed =
    new Date(
      `${dateKey}T12:00:00`
    );

  if (
    Number.isNaN(
      parsed.getTime()
    )
  ) {
    return dateKey;
  }

  return parsed
    .toLocaleDateString(
      "es-CL",
      {
        day: "numeric",
        month: "short",
      }
    )
    .replace(".", "");
};

const humanizeSlug = (
  value
) => {
  const normalized =
    String(value || "")
      .replace(/[-_]+/g, " ")
      .trim();

  if (!normalized) {
    return "Sin identificar";
  }

  return normalized
    .split(" ")
    .map((part) =>
      part
        ? part
            .charAt(0)
            .toUpperCase() +
          part.slice(1)
        : ""
    )
    .join(" ");
};


const CHILE_REGION_NAMES = {
  RM: "Región Metropolitana",
  AP: "Arica y Parinacota",
  TA: "Tarapacá",
  AN: "Antofagasta",
  AT: "Atacama",
  CO: "Coquimbo",
  VS: "Valparaíso",
  LI: "O’Higgins",
  ML: "Maule",
  NB: "Ñuble",
  BI: "Biobío",
  AR: "La Araucanía",
  LR: "Los Ríos",
  LL: "Los Lagos",
  AI: "Aysén",
  MA: "Magallanes",
};

const countryDisplayNames =
  typeof Intl !== "undefined" && Intl.DisplayNames
    ? new Intl.DisplayNames(["es-CL"], { type: "region" })
    : null;

const getCountryName = (code) => {
  const normalized = String(code || "").trim().toUpperCase();

  if (!normalized || normalized === "UNKNOWN") {
    return "Sin identificar";
  }

  try {
    return countryDisplayNames?.of(normalized) || normalized;
  } catch {
    return normalized;
  }
};


const getRealtimePageMeta = (rawPath) => {
  const raw =
    String(rawPath || "/");

  let pathname = raw;
  let search = "";

  try {
    const parsed =
      new URL(
        raw,
        "https://laminati.cl"
      );

    pathname =
      parsed.pathname || "/";
    search =
      parsed.search || "";
  } catch {
    const [pathPart, queryPart] =
      raw.split("?");

    pathname =
      pathPart || "/";
    search =
      queryPart
        ? `?${queryPart}`
        : "";
  }

  const params =
    new URLSearchParams(search);

  const collection =
    params.get("collection");

  const utmSource =
    params.get("utm_source");

  const knownPages = {
    "/": "Inicio",
    "/productos": "Productos",
    "/proyectos": "Proyectos",
    "/contacto": "Contacto",
    "/nosotros": "Nosotros",
  };

  let label =
    knownPages[pathname] ||
    null;

  let context = "";

  if (
    !label &&
    pathname.startsWith(
      "/productos/"
    )
  ) {
    const slug =
      pathname
        .split("/")
        .filter(Boolean)
        .at(-1);

    label =
      humanizeSlug(slug);

    context =
      "Producto";
  }

  if (!label) {
    const parts =
      pathname
        .split("/")
        .filter(Boolean);

    const lastPart =
      parts.at(-1);

    label =
      lastPart
        ? humanizeSlug(
            lastPart
          )
        : "Inicio";
  }

  if (collection) {
    context =
      `Colección: ${humanizeSlug(
        collection
      )}`;
  } else if (utmSource) {
    context =
      `Origen: ${humanizeSlug(
        utmSource
      )}`;
  } else if (!context) {
    context =
      pathname === "/"
        ? "Página principal"
        : pathname;
  }

  return {
    label,
    context,
    raw,
  };
};

function RealtimeDeviceIcon({
  deviceType,
  osName,
}) {
  const normalized =
    String(
      deviceType || ""
    ).toLowerCase();

  const normalizedOs =
    String(
      osName || ""
    ).toLowerCase();

  const base = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke:
      "currentColor",
    strokeWidth: "1.7",
    strokeLinecap:
      "round",
    strokeLinejoin:
      "round",
    className:
      "h-[15px] w-[15px]",
    "aria-hidden": true,
  };

  if (
    normalizedOs === "iphone" ||
    normalizedOs === "ipad" ||
    normalizedOs === "ios"
  ) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-[15px] w-[15px]"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M16.7 12.8c0-2.1 1.7-3.1 1.8-3.2-1-1.5-2.6-1.7-3.1-1.7-1.3-.1-2.6.8-3.3.8-.7 0-1.7-.8-2.9-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.1 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.2.9-1.3 1.3-2.6 1.3-2.7-.1 0-2.9-1.1-2.9-4.1Zm-2.2-6.3c.6-.8 1.1-1.9 1-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2-.5 2.7-1.3Z"
        />
      </svg>
    );
  }

  if (
    normalizedOs === "android"
  ) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="h-[15px] w-[15px]"
        aria-hidden="true"
      >
        <g
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M7.5 9.2h9a2 2 0 0 1 2 2v5.3a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-5.3a2 2 0 0 1 2-2Z" />
          <path d="M8.2 9.1c.4-2 1.8-3.4 3.8-3.4s3.4 1.4 3.8 3.4M9.2 5.6 8.2 4M14.8 5.6 15.8 4M8.8 12h.01M15.2 12h.01M5.5 11.5H4v4.7h1.5M18.5 11.5H20v4.7h-1.5M9 18.5V21M15 18.5V21" />
        </g>
      </svg>
    );
  }

  if (
    normalized === "mobile"
  ) {
    return (
      <svg {...base}>
        <rect
          x="7"
          y="2.5"
          width="10"
          height="19"
          rx="2.2"
        />
        <path d="M10 5h4M11 18.5h2" />
      </svg>
    );
  }

  if (
    normalized === "tablet"
  ) {
    return (
      <svg {...base}>
        <rect
          x="5"
          y="2.5"
          width="14"
          height="19"
          rx="2.3"
        />
        <path d="M11 18.5h2" />
      </svg>
    );
  }

  return (
    <svg {...base}>
      <rect
        x="3"
        y="4"
        width="18"
        height="12"
        rx="2"
      />
      <path d="M8 20h8M12 16v4" />
    </svg>
  );
}

function RealtimePageIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[14px] w-[14px]"
      aria-hidden="true"
    >
      <path d="M6 3h9l3 3v15H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v4h4" />
    </svg>
  );
}

function Icon({ type }) {
  const base = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke:
      "currentColor",
    strokeWidth: "1.7",
    strokeLinecap:
      "round",
    strokeLinejoin:
      "round",
    className:
      "h-[18px] w-[18px]",
    "aria-hidden": true,
  };

  if (type === "globe") return <svg {...base}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></svg>;
  if (type === "pin") return <svg {...base}><path d="M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>;
  if (type === "shield") return <svg {...base}><path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6Z"/><path d="m8 12 3 3 5-6"/></svg>;
  if (type === "message") return <svg {...base}><path d="M20 11a8 8 0 0 1-8 8 9 9 0 0 1-4-.9L3 20l1.8-5A8 8 0 1 1 20 11Z"/><path d="M8 11h8"/></svg>;
  if (
    type === "sessions"
  ) {
    return (
      <svg {...base}>
        <circle
          cx="8"
          cy="8"
          r="3"
        />
        <path d="M3 19a5 5 0 0 1 10 0" />
        <path d="M16 7h5M18.5 4.5v5" />
      </svg>
    );
  }

  if (
    type === "pages"
  ) {
    return (
      <svg {...base}>
        <path d="M6 3h9l3 3v15H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v4h4M8 12h8M8 16h5" />
      </svg>
    );
  }

  if (
    type === "products"
  ) {
    return (
      <svg {...base}>
        <path d="M4.5 7.5 12 3l7.5 4.5v9L12 21l-7.5-4.5v-9Z" />
        <path d="m4.8 7.7 7.2 4.2 7.2-4.2M12 12v8.4" />
      </svg>
    );
  }

  if (
    type === "search"
  ) {
    return (
      <svg {...base}>
        <circle
          cx="11"
          cy="11"
          r="7"
        />
        <path d="m16.5 16.5 4.5 4.5" />
      </svg>
    );
  }

  if (
    type === "checkout"
  ) {
    return (
      <svg {...base}>
        <path d="M4 5h2l2 10h9l2-7H7" />
        <circle
          cx="10"
          cy="19"
          r="1"
        />
        <circle
          cx="17"
          cy="19"
          r="1"
        />
      </svg>
    );
  }

  if (
    type === "orders"
  ) {
    return (
      <svg {...base}>
        <rect
          x="4"
          y="3"
          width="16"
          height="18"
          rx="2.5"
        />
        <path d="M8 8h8M8 12h8M8 16h4" />
      </svg>
    );
  }

  return (
    <svg {...base}>
      <path d="M4 19V10M10 19V5M16 19v-7M22 19V8M3 19h20" />
    </svg>
  );
}


const formatAnalyticsPeriod = (
  days
) => {
  const end =
    new Date();

  end.setHours(
    12,
    0,
    0,
    0
  );

  const start =
    new Date(end);

  start.setDate(
    end.getDate() -
      Math.max(
        0,
        Number(days || 1) -
          1
      )
  );

  const formatDay =
    (date) =>
      new Intl.DateTimeFormat(
        "es-CL",
        {
          day: "2-digit",
        }
      ).format(date);

  const formatMonthYear =
    (date) =>
      new Intl.DateTimeFormat(
        "es-CL",
        {
          month: "short",
          year: "numeric",
        }
      )
        .format(date)
        .replace(".", "");

  if (
    Number(days) === 1
  ) {
    return `${formatDay(
      end
    )} ${formatMonthYear(
      end
    )} · Hoy`;
  }

  const sameMonth =
    start.getMonth() ===
      end.getMonth() &&
    start.getFullYear() ===
      end.getFullYear();

  if (sameMonth) {
    return `${formatDay(
      start
    )}–${formatDay(
      end
    )} ${formatMonthYear(
      end
    )}`;
  }

  return `${formatDay(
    start
  )} ${formatMonthYear(
    start
  )} – ${formatDay(
    end
  )} ${formatMonthYear(
    end
  )}`;
};

function ProductMetricIcon({
  type,
  className = "h-4 w-4",
}) {
  const base = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke:
      "currentColor",
    strokeWidth: "1.7",
    strokeLinecap:
      "round",
    strokeLinejoin:
      "round",
    className,
    "aria-hidden": true,
  };

  if (type === "clicks") {
    return (
      <svg {...base}>
        <path d="m5 3 5.6 15.2 2.8-5.4 5.4-2.8L5 3Z" />
        <path d="m14.5 14.5 4 4" />
      </svg>
    );
  }

  if (type === "views") {
    return (
      <svg {...base}>
        <path d="M2.8 12s3.2-5 9.2-5 9.2 5 9.2 5-3.2 5-9.2 5-9.2-5-9.2-5Z" />
        <circle
          cx="12"
          cy="12"
          r="2.4"
        />
      </svg>
    );
  }

  if (
    type === "sessions"
  ) {
    return (
      <svg {...base}>
        <circle
          cx="9"
          cy="9"
          r="3"
        />
        <circle
          cx="17"
          cy="10"
          r="2.3"
        />
        <path d="M3.5 19c.7-3.2 2.6-4.8 5.5-4.8s4.8 1.6 5.5 4.8M14 15.2c2.8-.5 4.8.8 5.8 3.8" />
      </svg>
    );
  }

  if (type === "search") {
    return (
      <svg {...base}>
        <circle
          cx="10.5"
          cy="10.5"
          r="6"
        />
        <path d="m15 15 5 5" />
      </svg>
    );
  }

  return (
    <svg {...base}>
      <path d="M20 11.5a8 8 0 0 1-11.8 7l-4.2 1.1 1.1-4A8 8 0 1 1 20 11.5Z" />
      <path d="M8.5 8.5c.4 2.9 2.1 4.6 5 5" />
    </svg>
  );
}

function ProductMetric({
  type,
  label,
  value,
  featured = false,
}) {
  return (
    <div
      className={`flex min-w-0 items-center gap-2 ${
        featured
          ? "justify-center"
          : ""
      }`}
    >
      <span
        className={`flex shrink-0 items-center justify-center rounded-xl ${
          featured
            ? "h-9 w-9 bg-white text-neutral-700"
            : "h-7 w-7 bg-white text-neutral-600"
        }`}
      >
        <ProductMetricIcon
          type={type}
        />
      </span>

      <div className="min-w-0">
        <p
          className={`font-semibold leading-none text-neutral-950 ${
            featured
              ? "text-base"
              : "text-xs"
          }`}
        >
          {formatCount(
            value
          )}
        </p>

        <p className="mt-1 truncate text-[8px] uppercase tracking-[0.08em] text-neutral-500">
          {label}
        </p>
      </div>
    </div>
  );
}

function KpiCard({ label, value, helper, badge = null, accent = "#111111", icon = "sessions", featured = false }) {
  return (
    <article className={`min-w-0 rounded-2xl border p-4 shadow-sm ${featured ? "border-neutral-950 bg-neutral-950 text-white" : "border-neutral-200 bg-white text-neutral-950"}`}>
      <div className="flex items-center justify-between gap-2">
        <p className={`text-[10px] font-semibold uppercase tracking-wider ${featured ? "text-neutral-300" : "text-neutral-500"}`}>{label}</p>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ color: featured ? "#fff" : accent, backgroundColor: featured ? "#333333" : `${accent}12` }}><Icon type={icon} /></span>
      </div>
      <p className="mt-2 break-words text-[30px] font-semibold leading-none tracking-tight tabular-nums">{value}</p>
      <p className={`mt-2 text-xs leading-5 ${featured ? "text-neutral-300" : "text-neutral-500"}`}>{helper}</p>
      {badge ? <span className="mt-2 inline-flex rounded-lg bg-neutral-100 px-2 py-1 text-xs text-neutral-600">{badge}</span> : null}
    </article>
  );
}

function SummaryMetric({ label, value, helper, icon = "sessions", accent = "#171717" }) {
  return (
    <div className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">{label}</p>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl" style={{color: accent, backgroundColor: `${accent}12`}}><Icon type={icon} /></span>
      </div>
      <p className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-neutral-950">{value}</p>
      <p className="mt-1 text-xs leading-5 text-neutral-500">{helper}</p>
    </div>
  );
}

function DashboardCard({
  eyebrow = null,
  title,
  description,
  children,
  className = "",
  action = null,
}) {
  return (
    <section
      className={`min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm ${className}`}
    >
      <div className="flex flex-col gap-4 border-b border-black/[0.045] px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-5">
        <div>
          {eyebrow ? (
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              {eyebrow}
            </p>
          ) : null}

          <h2 className={`${eyebrow ? "mt-2" : ""} text-[20px] font-semibold tracking-[-0.035em] text-neutral-950`}>
            {title}
          </h2>

          {description ? (
            <p className="mt-1.5 text-xs leading-5 text-neutral-400">
              {description}
            </p>
          ) : null}
        </div>

        {action}
      </div>

      <div className="px-4 py-4 sm:px-5 sm:py-5">
        {children}
      </div>
    </section>
  );
}

function EmptyState({
  message,
  compact = false,
}) {
  return (
    <div
      className={`flex items-center justify-center rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-6 text-center ${
        compact
          ? "min-h-28"
          : "min-h-52"
      }`}
    >
      <p className="max-w-sm text-xs leading-5 text-neutral-400">
        {message}
      </p>
    </div>
  );
}

function ChartTooltip({
  active,
  payload,
  label,
}) {
  if (
    !active ||
    !Array.isArray(payload) ||
    !payload.length
  ) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-black/[0.08] bg-white/95 px-3.5 py-3 shadow-xl backdrop-blur">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">
        {label}
      </p>

      <div className="space-y-1.5">
        {payload.map(
          (item) => (
            <div
              key={
                item.dataKey ||
                item.name
              }
              className="flex min-w-36 items-center justify-between gap-5"
            >
              <span className="text-xs text-neutral-500">
                {item.name}
              </span>

              <strong className="text-xs font-semibold text-neutral-950">
                {formatCount(
                  item.value
                )}
              </strong>
            </div>
          )
        )}
      </div>
    </div>
  );
}

function RankingBars({
  rows,
  labelKey,
  valueKey,
  secondaryKey = null,
  emptyMessage,
  maxItems = 7,
  colors = null,
}) {
  const items =
    rows
      .slice(0, maxItems)
      .map((row) => ({
        label:
          row[labelKey] ||
          "Sin identificar",
        value:
          toNumber(
            row[valueKey]
          ),
        secondary:
          secondaryKey
            ? toNumber(
                row[
                  secondaryKey
                ]
              )
            : 0,
      }));

  if (!items.length) {
    return (
      <EmptyState
        message={emptyMessage}
        compact
      />
    );
  }

  const max =
    Math.max(
      1,
      ...items.map(
        (item) =>
          item.value +
          item.secondary
      )
    );

  return (
    <div className="space-y-4">
      {items.map(
        (item, index) => {
          const total =
            item.value +
            item.secondary;

          const width =
            Math.max(
              4,
              (total / max) *
                100
            );

          const primaryWidth =
            total > 0
              ? (item.value /
                  total) *
                100
              : 0;

          return (
            <div
              key={`${item.label}-${index}`}
            >
              <div className="mb-1.5 flex items-center justify-between gap-4">
                <span className="min-w-0 truncate text-xs font-medium text-neutral-700">
                  {item.label}
                </span>

                <span className="shrink-0 text-[11px] font-semibold text-neutral-900">
                  {formatCount(
                    total
                  )}
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className="flex h-full overflow-hidden rounded-full"
                  style={{
                    width: `${width}%`,
                  }}
                >
                  <span
                    className="h-full"
                    style={{
                      width: `${primaryWidth}%`,
                      backgroundColor:
                        colors?.length
                          ? colors[
                              index %
                                colors.length
                            ]
                          : "#171717",
                    }}
                  />

                  {secondaryKey ? (
                    <span
                      className="h-full flex-1 bg-neutral-400"
                    />
                  ) : null}
                </div>
              </div>
            </div>
          );
        }
      )}
    </div>
  );
}

function Funnel({
  sessions,
  productViews,
  checkoutStarts,
  ordersCreated,
}) {
  const stages = [
    {
      label: "Sesiones",
      value: sessions,
      helper:
        "Tráfico total",
    },
    {
      label:
        "Vistas de producto",
      value:
        productViews,
      helper: `${formatPercent(
        safePercent(
          productViews,
          sessions
        )
      )} de sesiones`,
    },
    {
      label:
        "Inicio checkout",
      value:
        checkoutStarts,
      helper: `${formatPercent(
        safePercent(
          checkoutStarts,
          sessions
        )
      )} de sesiones`,
    },
    {
      label:
        "Pedidos creados",
      value:
        ordersCreated,
      helper: `${formatPercent(
        safePercent(
          ordersCreated,
          sessions
        )
      )} de sesiones`,
    },
  ];

  const max =
    Math.max(
      1,
      ...stages.map(
        (item) => item.value
      )
    );

  return (
    <div className="space-y-4">
      {stages.map(
        (stage, index) => {
          const width =
            Math.max(
              stage.value > 0
                ? 6
                : 0,
              (stage.value /
                max) *
                100
            );

          return (
            <div
              key={stage.label}
            >
              <div className="mb-1.5 flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-neutral-700">
                    {stage.label}
                  </p>
                  <p className="mt-0.5 text-[10px] text-neutral-400">
                    {
                      stage.helper
                    }
                  </p>
                </div>

                <strong className="text-lg font-semibold tracking-[-0.035em] text-neutral-950">
                  {formatCount(
                    stage.value
                  )}
                </strong>
              </div>

              <div className="h-2.5 overflow-hidden rounded-full bg-neutral-100">
                <div
                  className={`h-full rounded-full ${
                    index ===
                    stages.length -
                      1
                      ? "bg-black"
                      : "bg-neutral-700"
                  }`}
                  style={{
                    width: `${width}%`,
                    opacity:
                      1 -
                      index *
                        0.14,
                  }}
                />
              </div>
            </div>
          );
        }
      )}
    </div>
  );
}

function DeviceDonut({
  rows,
}) {
  const data =
    rows.map((row) => ({
      name:
        humanizeSlug(
          pick(
            row,
            [
              "device_type",
              "device",
              "type",
            ],
            "unknown"
          )
        ),
      value:
        toNumber(
          pick(
            row,
            [
              "sessions",
              "session_count",
              "count",
              "total",
            ],
            0
          )
        ),
    }));

  const total =
    data.reduce(
      (sum, row) =>
        sum + row.value,
      0
    );

  if (!data.length) {
    return (
      <EmptyState
        message="Todavía no hay información de dispositivos."
        compact
      />
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-[150px_1fr] sm:items-center">
      <div className="relative mx-auto h-[140px] w-[140px]">
        <ResponsiveContainer
          width="100%"
          height="100%"
        >
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={43}
              outerRadius={64}
              paddingAngle={2}
              stroke="none"
            >
              {data.map(
                (
                  entry,
                  index
                ) => (
                  <Cell
                    key={`${entry.name}-${index}`}
                    fill={
                      DEVICE_COLORS[
                        index %
                          DEVICE_COLORS.length
                      ]
                    }
                  />
                )
              )}
            </Pie>
            <Tooltip
              content={
                <ChartTooltip />
              }
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <strong className="text-xl font-semibold tracking-[-0.04em] text-neutral-950">
            {formatCount(
              total
            )}
          </strong>
          <span className="text-[9px] uppercase tracking-[0.16em] text-neutral-400">
            sesiones
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {data.map(
          (row, index) => (
            <div
              key={row.name}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    background:
                      DEVICE_COLORS[
                        index %
                          DEVICE_COLORS.length
                      ],
                  }}
                />

                <span className="truncate text-xs text-neutral-500">
                  {row.name}
                </span>
              </div>

              <span className="shrink-0 text-xs font-semibold text-neutral-800">
                {formatPercent(
                  safePercent(
                    row.value,
                    total
                  ),
                  0
                )}
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}

function LocationList({
  rows,
  colors = null,
}) {
  const items =
    rows.slice(0, 7);

  if (!items.length) {
    return (
      <EmptyState
        message="Todavía no hay información geográfica."
        compact
      />
    );
  }

  const total =
    rows.reduce(
      (sum, row) =>
        sum +
        toNumber(
          pick(
            row,
            [
              "sessions",
              "session_count",
              "count",
              "total",
            ],
            0
          )
        ),
      0
    );

  return (
    <div className="divide-y divide-neutral-100">
      {items.map(
        (row, index) => {
          const sessions =
            toNumber(
              pick(
                row,
                [
                  "sessions",
                  "session_count",
                  "count",
                  "total",
                ],
                0
              )
            );

          const main =
            pick(
              row,
              [
                "location_label",
                "commune",
                "city",
                "region",
                "country_code",
              ],
              "Sin identificar"
            );

          const detail =
            [
              pick(
                row,
                ["city"]
              ),
              pick(
                row,
                [
                  "region_code",
                  "region",
                ]
              ),
              pick(
                row,
                [
                  "country_code",
                  "country",
                ]
              ),
            ]
              .filter(
                (
                  value,
                  valueIndex,
                  array
                ) =>
                  value &&
                  array.indexOf(
                    value
                  ) ===
                    valueIndex
              )
              .join(" · ");

          return (
            <div
              key={`${main}-${index}`}
              className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="h-8 w-1 shrink-0 rounded-full"
                  style={{
                    backgroundColor:
                      colors?.length
                        ? colors[
                            index %
                              colors.length
                          ]
                        : "#d4d4d4",
                  }}
                />

                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-neutral-700">
                    {main}
                  </p>

                  <p className="mt-0.5 truncate text-[10px] text-neutral-400">
                    {detail ||
                      "Ubicación aproximada"}
                  </p>
                </div>
              </div>

              <div className="shrink-0 text-right">
                <p className="text-xs font-semibold text-neutral-900">
                  {formatCount(
                    sessions
                  )}
                </p>

                <p className="text-[9px] text-neutral-400">
                  {formatPercent(
                    safePercent(
                      sessions,
                      total
                    ),
                    0
                  )}
                </p>
              </div>
            </div>
          );
        }
      )}
    </div>
  );
}


function AnonymousVisitorsPanel({
  visitors,
  selectedVisitorId,
  visitorDetail,
  detailLoading,
  onSelect,
}) {
  const [detailOpen, setDetailOpen] = useState(false);
  useEffect(() => {
    if (!detailOpen) return;
    const onKey = (event) => { if (event.key === "Escape") setDetailOpen(false); };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = previousOverflow; };
  }, [detailOpen]);
  if (!visitors.length) {
    return (
      <EmptyState
        message="Todavía no hay sesiones anónimas con interacción comercial para este período."
        compact
      />
    );
  }

  const detail = unwrap(visitorDetail);
  const session = detail?.session || null;
  const detailProducts = Array.isArray(detail?.products) ? detail.products : [];
  const detailEvents = Array.isArray(detail?.events) ? detail.events : [];

  const formatEvent = (event) => {
    const type = String(event?.event_type || "");

    if (type === "SEARCH") {
      return `Buscó “${event?.search_term || "—"}”`;
    }

    if (type === "PRODUCT_CLICK") {
      return `Click en ${event?.product_code || "producto"}${event?.product_name && event?.product_name !== event?.product_code ? ` · ${event.product_name}` : ""}`;
    }

    if (type === "PRODUCT_VIEW") {
      return `Vio ${event?.product_code || "producto"}${event?.product_name && event?.product_name !== event?.product_code ? ` · ${event.product_name}` : ""}`;
    }

    if (type === "WHATSAPP_CLICK") {
      return `WhatsApp · ${event?.product_code || "producto"}${event?.product_name && event?.product_name !== event?.product_code ? ` · ${event.product_name}` : ""}`;
    }

    if (type === "COLLECTION_VIEW") {
      return `Colección · ${humanizeSlug(event?.collection_slug)}`;
    }

    if (type === "PAGE_VIEW") {
      return `Página · ${event?.page_path || "/"}`;
    }

    return type.replaceAll("_", " ");
  };

  return (
    <div className="min-w-0">
      <div className="grid max-h-[720px] gap-3 overflow-y-auto pr-1 md:grid-cols-2 2xl:grid-cols-3">
        {visitors.map((visitor) => {
          const sessionId = visitor.session_id;
          const active = sessionId === selectedVisitorId;
          const clickedProducts = Array.isArray(visitor.clicked_products)
            ? visitor.clicked_products.filter(Boolean)
            : [];
          const clickedProductDetails = Array.isArray(visitor.clicked_product_details)
            ? visitor.clicked_product_details.filter(Boolean)
            : [];

          const location = [
            visitor.commune || visitor.city,
            visitor.country_code,
          ]
            .filter(Boolean)
            .join(" · ");

          return (
            <button
              key={sessionId}
              type="button"
              onClick={() => { setDetailOpen(true); onSelect(sessionId); }}
              className={`w-full rounded-2xl border px-4 py-3 text-left transition ${
                active
                  ? "border-black bg-black text-white"
                  : "border-black/[0.06] bg-[#f7f6f4] text-neutral-900 hover:border-black/15"
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-semibold ${active ? "text-white" : "text-neutral-950"}`}>
                      Visitante {visitor.visitor_label || "anónimo"}
                    </span>
                    <span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${
                      active ? "bg-white/10 text-white/70" : "bg-white text-neutral-400"
                    }`}>
                      {visitor.device_type || "dispositivo desconocido"}
                    </span>
                  </div>

                  <p className={`mt-1 text-[10px] ${active ? "text-white/50" : "text-neutral-400"}`}>
                    {location || "Ubicación no disponible"}
                  </p>

                  {clickedProductDetails.length || clickedProducts.length ? (
                    <p className={`mt-2 truncate text-[10px] ${active ? "text-white/70" : "text-neutral-500"}`}>
                      Clicks: {(clickedProductDetails.length
                        ? clickedProductDetails.slice(0, 4).map((item) =>
                            `${item.code}${item.name && item.name !== item.code ? ` · ${item.name}` : ""}`
                          )
                        : clickedProducts.slice(0, 5)
                      ).join(", ")}
                    </p>
                  ) : null}
                </div>

                <div className="shrink-0 text-right">
                  <p className={`text-[9px] uppercase tracking-[0.12em] ${active ? "text-white/45" : "text-neutral-400"}`}>
                    Score
                  </p>
                  <p className={`mt-1 text-lg font-semibold ${active ? "text-white" : "text-neutral-950"}`}>
                    {formatCount(visitor.engagement_score)}
                  </p>
                </div>
              </div>

              <div className={`mt-3 grid grid-cols-4 gap-2 border-t pt-2.5 ${active ? "border-white/10" : "border-black/[0.05]"}`}>
                {[
                  ["Vistas", visitor.product_views],
                  ["Clicks", visitor.product_clicks],
                  ["Búsquedas", visitor.searches],
                  ["WhatsApp", visitor.whatsapp_clicks],
                ].map(([label, value]) => (
                  <div key={label}>
                    <p className={`text-[8px] uppercase tracking-[0.1em] ${active ? "text-white/40" : "text-neutral-400"}`}>
                      {label}
                    </p>
                    <p className={`mt-1 text-xs font-semibold ${active ? "text-white" : "text-neutral-800"}`}>
                      {formatCount(value)}
                    </p>
                  </div>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {detailOpen && (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-3 sm:p-6" onClick={() => setDetailOpen(false)}>
        <section role="dialog" aria-modal="true" aria-label="Recorrido del visitante" className="relative flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
          <div className="h-[3px] shrink-0 bg-gradient-to-r from-[#e45e59] via-[#ec4899] to-[#7625ff]" />
          <header className="flex shrink-0 items-center justify-between border-b border-neutral-100 p-4 sm:px-6">
            <div><p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Analytics · Visitantes</p><h2 className="text-lg font-semibold">Detalle de sesión</h2></div>
            <button type="button" autoFocus onClick={() => setDetailOpen(false)} aria-label="Cerrar detalle" className="flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 text-xl hover:bg-neutral-50">×</button>
          </header>
          <div className="min-h-0 overflow-y-auto p-4 sm:p-6">
        {detailLoading ? (
          <div className="flex min-h-[320px] items-center justify-center text-xs text-neutral-400">
            Cargando recorrido…
          </div>
        ) : session ? (
          <>
            <div className="border-b border-neutral-100 pb-4">
              <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                Recorrido del visitante
              </p>
              <h3 className="mt-2 text-lg font-semibold tracking-[-0.03em] text-neutral-950">
                Visitante {session.visitor_label}
              </h3>
              <p className="mt-1 text-[10px] text-neutral-400">
                {[session.commune || session.city, session.country_code, session.device_type]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            </div>

            {detailProducts.length ? (
              <div className="mt-4">
                <p className="text-[9px] font-semibold uppercase tracking-[0.15em] text-neutral-400">
                  Productos de interés
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {detailProducts.slice(0, 8).map((product) => (
                    <span
                      key={product.product_code}
                      className="rounded-full bg-[#f3f1ee] px-3 py-1.5 text-[10px] font-medium text-neutral-700"
                    >
                      {product.product_code}{product.product_name && product.product_name !== product.product_code ? ` · ${product.product_name}` : ""} · {formatCount(product.clicks)} clicks · {formatCount(product.views)} vistas
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-5 max-h-[360px] space-y-2 overflow-y-auto pr-1">
              {detailEvents.length ? (
                detailEvents.map((event) => (
                  <div
                    key={event.id}
                    className="grid grid-cols-[64px_1fr] gap-3 rounded-xl bg-[#f7f6f4] px-3 py-2.5"
                  >
                    <span className="text-[9px] font-medium text-neutral-400">
                      {new Date(event.created_at).toLocaleTimeString("es-CL", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span className="min-w-0 break-words text-[10px] font-medium text-neutral-700">
                      {formatEvent(event)}
                    </span>
                  </div>
                ))
              ) : (
                <p className="py-10 text-center text-xs text-neutral-400">
                  No hay eventos disponibles para esta sesión.
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="flex min-h-[320px] items-center justify-center px-6 text-center text-xs leading-5 text-neutral-400">
            Selecciona un visitante para revisar qué buscó, qué productos abrió y en cuáles hizo click.
          </div>
        )}
          </div>
        </section>
      </div>
      )}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  const [
    days,
    setDays,
  ] = useState(1);

  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState("");

  const [
    updatedAt,
    setUpdatedAt,
  ] = useState(null);

  const [
    realtimeData,
    setRealtimeData,
  ] = useState(null);

  const [
    realtimeError,
    setRealtimeError,
  ] = useState("");


  const [selectedVisitorId, setSelectedVisitorId] = useState(null);
  const [visitorDetail, setVisitorDetail] = useState(null);
  const [visitorDetailLoading, setVisitorDetailLoading] = useState(false);

  const [
    data,
    setData,
  ] = useState({
    overview: null,
    products: null,
    collections: null,
    locations: null,
    searches: null,
    sources: null,
    devices: null,
    visitors: null,
  });

  const loadRealtime =
    useCallback(
      async (
        signal
      ) => {
        try {
          const response =
            await getAdminAnalyticsRealtime(
              signal
            );

          if (
            signal?.aborted
          ) {
            return;
          }

          setRealtimeData(
            response
          );
          setRealtimeError(
            ""
          );
        } catch (loadError) {
          if (
            signal?.aborted
          ) {
            return;
          }

          setRealtimeError(
            loadError?.message ||
              "No fue posible cargar la actividad en tiempo real."
          );
        }
      },
      []
    );

  const loadAnalytics =
    useCallback(
      async (
        signal
      ) => {
        setLoading(true);
        setError("");

        const requests =
          await Promise.allSettled(
            [
              getAdminAnalyticsOverview(
                days,
                signal
              ),
              getAdminAnalyticsProducts(
                days,
                signal
              ),
              getAdminAnalyticsCollections(
                days,
                signal
              ),
              getAdminAnalyticsLocations(
                days,
                signal
              ),
              getAdminAnalyticsSearches(
                days,
                signal
              ),
              getAdminAnalyticsSources(
                days,
                signal
              ),
              getAdminAnalyticsDevices(
                days,
                signal
              ),
              getAdminAnalyticsVisitors(
                days,
                signal
              ),
            ]
          );

        if (
          signal?.aborted
        ) {
          return;
        }

        const keys = [
          "overview",
          "products",
          "collections",
          "locations",
          "searches",
          "sources",
          "devices",
          "visitors",
        ];

        const nextData =
          {};

        const failures =
          [];

        requests.forEach(
          (
            result,
            index
          ) => {
            const key =
              keys[index];

            if (
              result.status ===
              "fulfilled"
            ) {
              nextData[key] =
                result.value;
            } else {
              nextData[key] =
                null;
              failures.push(
                result.reason
              );
            }
          }
        );

        setData(nextData);
        setUpdatedAt(
          new Date()
        );

        if (
          failures.length ===
          requests.length
        ) {
          setError(
            failures[0]
              ?.message ||
              "No fue posible cargar Analytics."
          );
        } else if (
          failures.length >
          0
        ) {
          setError(
            "Algunas métricas no pudieron cargarse. Los datos disponibles se muestran igualmente."
          );
        }

        setSelectedVisitorId(null);
        setVisitorDetail(null);
        setLoading(false);
      },
      [days]
    );

  useEffect(() => {
    const controller =
      new AbortController();

    loadAnalytics(
      controller.signal
    );

    return () => {
      controller.abort();
    };
  }, [loadAnalytics]);

  useEffect(() => {
    const controller =
      new AbortController();

    loadRealtime(
      controller.signal
    );

    const intervalId =
      window.setInterval(
        () => {
          void loadRealtime();
        },
        15_000
      );

    return () => {
      controller.abort();
      window.clearInterval(
        intervalId
      );
    };
  }, [loadRealtime]);

  const realtime =
    unwrap(
      realtimeData
    );

  const realtimeSummary =
    realtime?.summary || {};

  const realtimePages =
    Array.isArray(
      realtime?.pages
    )
      ? realtime.pages
      : [];

  const realtimeRecent =
    Array.isArray(
      realtime?.recent
    )
      ? realtime.recent
      : [];

  const realtimeActivity =
    Array.isArray(
      realtime?.activity
    )
      ? realtime.activity
      : [];

  const realtimeActivityMax =
    Math.max(
      1,
      ...realtimeActivity.map(
        (item) =>
          toNumber(
            item.sessions
          )
      )
    );

  const formatSecondsAgo =
    (value) => {
      const seconds =
        Math.max(
          0,
          toNumber(value)
        );

      if (seconds < 5) {
        return "Ahora";
      }

      if (seconds < 60) {
        return `Hace ${Math.round(seconds)} s`;
      }

      return `Hace ${Math.max(
        1,
        Math.round(
          seconds / 60
        )
      )} min`;
    };

  const overview =
    unwrap(data.overview);

  const summary =
    overview?.summary ||
    overview?.metrics ||
    overview ||
    {};

  const audience =
    overview?.audience || {};

  const locationPayload =
    unwrap(data.locations);

  const trafficRows =
    rowsFrom(
      overview,
      [
        "traffic",
        "daily",
        "timeline",
        "series",
      ]
    );

  const products =
    rowsFrom(
      data.products,
      ["products"]
    );

  const collections =
    rowsFrom(
      data.collections,
      ["collections"]
    );

  const locations =
    rowsFrom(
      data.locations,
      [
        "locations",
        "communes",
        "cities",
      ]
    );

  const countries =
    rowsFrom(
      locationPayload,
      ["countries"]
    ).map((row) => ({
      ...row,
      label: getCountryName(
        pick(row, ["country_code"], "UNKNOWN")
      ),
      value: toNumber(
        pick(row, ["sessions", "count", "total"], 0)
      ),
    }));

  const chileRegions =
    rowsFrom(
      locationPayload,
      ["chile_regions"]
    ).map((row) => {
      const code = pick(row, ["region_code"], "UNKNOWN");

      return {
        ...row,
        label:
          CHILE_REGION_NAMES[code] ||
          (code === "UNKNOWN"
            ? "Región sin identificar"
            : code),
        value: toNumber(
          pick(row, ["sessions", "count", "total"], 0)
        ),
      };
    });

  const chileLocations =
    rowsFrom(
      locationPayload,
      ["chile_locations"]
    );

  const searches =
    rowsFrom(
      data.searches,
      [
        "searches",
        "terms",
      ]
    );

  const sources =
    rowsFrom(
      data.sources,
      [
        "sources",
        "referrers",
      ]
    );

  const devices =
    rowsFrom(
      data.devices,
      ["devices"]
    );

  const visitors =
    rowsFrom(
      data.visitors,
      ["visitors"]
    );


  const handleSelectVisitor = useCallback(
    async (sessionId) => {
      if (!sessionId) return;

      setSelectedVisitorId(sessionId);
      setVisitorDetailLoading(true);

      try {
        const response = await getAdminAnalyticsVisitorDetail(
          sessionId,
          days
        );
        setVisitorDetail(response);
      } catch (requestError) {
        setVisitorDetail(null);
        setError(
          requestError?.message ||
          "No fue posible cargar el recorrido del visitante."
        );
      } finally {
        setVisitorDetailLoading(false);
      }
    },
    [days]
  );

  const metrics =
    useMemo(
      () => ({
        humanSessions:
          toNumber(
            pick(
              audience,
              ["human_sessions", "sessions"],
              pick(summary, ["sessions", "total_sessions"], 0)
            )
          ),
        chileSessions:
          toNumber(
            pick(
              audience,
              ["chile_sessions"],
              0
            )
          ),
        internationalSessions:
          toNumber(
            pick(
              audience,
              ["international_sessions"],
              0
            )
          ),
        suspectedBotSessions:
          toNumber(
            pick(
              audience,
              ["suspected_bot_sessions"],
              0
            )
          ),
        sessions:
          toNumber(
            pick(
              summary,
              [
                "sessions",
                "total_sessions",
              ]
            )
          ),
        pageViews:
          toNumber(
            pick(
              summary,
              [
                "page_views",
                "pageViews",
              ]
            )
          ),
        productViews:
          toNumber(
            pick(
              summary,
              [
                "product_views",
                "productViews",
              ]
            )
          ),
        productClicks:
          toNumber(
            pick(
              summary,
              [
                "product_clicks",
                "productClicks",
              ]
            )
          ),
        collectionViews:
          toNumber(
            pick(
              summary,
              [
                "collection_views",
                "collectionViews",
              ]
            )
          ),
        collectionClicks:
          toNumber(
            pick(
              summary,
              [
                "collection_clicks",
                "collectionClicks",
              ]
            )
          ),
        searches:
          toNumber(
            pick(
              summary,
              [
                "searches",
                "search_count",
                "search_events",
              ]
            )
          ),
        noResults:
          toNumber(
            pick(
              summary,
              [
                "searches_no_results",
                "search_no_results",
                "no_result_searches",
                "no_results",
              ]
            )
          ),
        whatsapp:
          toNumber(
            pick(
              summary,
              [
                "whatsapp_clicks",
                "whatsapp",
              ]
            )
          ),
        checkoutStarts:
          toNumber(
            pick(
              summary,
              [
                "checkout_starts",
                "checkoutStarts",
              ]
            )
          ),
        ordersCreated:
          toNumber(
            pick(
              summary,
              [
                "orders_created",
                "ordersCreated",
              ]
            )
          ),
        conversion:
          toNumber(
            pick(
              summary,
              [
                "order_conversion_rate",
                "conversion_rate",
              ]
            )
          ),
      }),
      [summary, audience]
    );

  const timeline =
    useMemo(() => {
      const byDate =
        new Map();

      trafficRows.forEach(
        (row) => {
          const dateKey =
            normalizeDateKey(
              pick(
                row,
                [
                  "day",
                  "date",
                  "created_date",
                  "period",
                ],
                ""
              )
            );

          if (!dateKey) {
            return;
          }

          byDate.set(
            dateKey,
            {
              sessions:
                toNumber(
                  pick(
                    row,
                    [
                      "sessions",
                      "session_count",
                    ],
                    0
                  )
                ),
              chileSessions:
                toNumber(
                  pick(
                    row,
                    ["chile_sessions"],
                    0
                  )
                ),
              internationalSessions:
                toNumber(
                  pick(
                    row,
                    ["international_sessions"],
                    0
                  )
                ),
              suspectedBotSessions:
                toNumber(
                  pick(
                    row,
                    ["suspected_bot_sessions"],
                    0
                  )
                ),
            }
          );
        }
      );

      const result = [];
      const today =
        new Date();

      today.setHours(
        12,
        0,
        0,
        0
      );

      for (
        let offset =
          days - 1;
        offset >= 0;
        offset -= 1
      ) {
        const date =
          new Date(today);

        date.setDate(
          today.getDate() -
            offset
        );

        const year =
          date.getFullYear();

        const month =
          String(
            date.getMonth() +
              1
          ).padStart(
            2,
            "0"
          );

        const day =
          String(
            date.getDate()
          ).padStart(
            2,
            "0"
          );

        const key =
          `${year}-${month}-${day}`;

        const existing =
          byDate.get(key) ||
          {
            sessions: 0,
            chileSessions: 0,
            internationalSessions: 0,
            suspectedBotSessions: 0,
          };

        result.push({
          date: key,
          label:
            formatDateLabel(
              key
            ),
          sessions:
            existing.sessions,
          chileSessions:
            existing.chileSessions,
          internationalSessions:
            existing.internationalSessions,
          suspectedBotSessions:
            existing.suspectedBotSessions,
        });
      }

      return result;
    }, [
      trafficRows,
      days,
    ]);

  const productChart =
    useMemo(
      () =>
        products
          .slice(0, 8)
          .map((row) => ({
            product:
              pick(
                row,
                [
                  "product_name",
                  "name",
                  "product_code",
                  "code",
                  "sku",
                ],
                "Producto"
              ),
            views:
              toNumber(
                pick(
                  row,
                  [
                    "views",
                    "product_views",
                    "view_count",
                  ],
                  0
                )
              ),
            clicks:
              toNumber(
                pick(
                  row,
                  [
                    "clicks",
                    "product_clicks",
                    "click_count",
                  ],
                  0
                )
              ),
            searchClicks:
              toNumber(
                pick(
                  row,
                  [
                    "search_clicks",
                    "searchClicks",
                  ],
                  0
                )
              ),
            whatsapp:
              toNumber(
                pick(
                  row,
                  [
                    "whatsapp_clicks",
                    "whatsapp",
                  ],
                  0
                )
              ),
            uniqueSessions:
              toNumber(
                pick(
                  row,
                  [
                    "unique_sessions",
                    "uniqueSessions",
                  ],
                  0
                )
              ),
            score:
              toNumber(
                pick(
                  row,
                  [
                    "engagement_score",
                    "engagementScore",
                  ],
                  0
                )
              ),
          })),
      [products]
    );

  const mostClickedProducts =
    useMemo(
      () =>
        [...products]
          .map((row) => ({
            code: pick(row, ["product_code", "product_sku", "sku", "code"], "—"),
            name: pick(row, ["product_name", "name"], "Producto"),
            clicks: toNumber(pick(row, ["clicks", "product_clicks", "click_count"], 0)),
            views: toNumber(pick(row, ["views", "product_views", "view_count"], 0)),
            searchClicks: toNumber(pick(row, ["search_clicks", "searchClicks"], 0)),
            whatsapp: toNumber(pick(row, ["whatsapp_clicks", "whatsapp"], 0)),
            uniqueSessions: toNumber(pick(row, ["unique_sessions", "uniqueSessions"], 0)),
          }))
          .filter((row) => row.clicks > 0)
          .sort((a, b) => b.clicks - a.clicks || b.views - a.views)
          .slice(0, 10),
      [products]
    );

  const collectionRows =
    useMemo(
      () =>
        collections.map(
          (row) => ({
            label:
              humanizeSlug(
                pick(
                  row,
                  [
                    "collection_name",
                    "name",
                    "collection_slug",
                    "slug",
                  ],
                  ""
                )
              ),
            views:
              toNumber(
                pick(
                  row,
                  [
                    "views",
                    "collection_views",
                    "view_count",
                  ],
                  0
                )
              ),
            clicks:
              toNumber(
                pick(
                  row,
                  [
                    "clicks",
                    "collection_clicks",
                    "interactions",
                    "click_count",
                  ],
                  0
                )
              ),
          })
        ),
      [collections]
    );

  const searchRows =
    useMemo(
      () =>
        searches.map(
          (row) => ({
            label:
              String(
                pick(
                  row,
                  [
                    "search_term",
                    "term",
                    "query",
                  ],
                  "Sin término"
                )
              ),
            searches:
              toNumber(
                pick(
                  row,
                  [
                    "searches",
                    "search_count",
                    "count",
                    "total",
                  ],
                  0
                )
              ),
            noResults:
              toNumber(
                pick(
                  row,
                  [
                    "no_results",
                    "no_result_count",
                    "search_no_results",
                  ],
                  0
                )
              ),
          })
        ),
      [searches]
    );

  const sourceRows =
    useMemo(
      () =>
        sources.map(
          (row) => ({
            label:
              humanizeSlug(
                pick(
                  row,
                  [
                    "source",
                    "utm_source",
                    "referrer",
                    "channel",
                  ],
                  "direct"
                )
              ),
            value:
              toNumber(
                pick(
                  row,
                  [
                    "sessions",
                    "session_count",
                    "count",
                    "total",
                  ],
                  0
                )
              ),
          })
        ),
      [sources]
    );

  const searchSuccess =
    Math.max(
      0,
      metrics.searches
    ) > 0
      ? Math.max(
          0,
          100 -
            safePercent(
              metrics.noResults,
              metrics.searches +
                metrics.noResults
            )
        )
      : 0;

  const checkoutRate =
    safePercent(
      metrics.checkoutStarts,
      metrics.sessions
    );

  const productCtr =
    safePercent(
      metrics.productClicks,
      metrics.productViews
    );

  const periodEndDate =
    new Date();

  const periodStartDate =
    new Date(
      periodEndDate
    );

  periodStartDate.setDate(
    periodEndDate.getDate() -
      Math.max(
        days - 1,
        0
      )
  );

  const periodStartLabel =
    periodStartDate.toLocaleDateString(
      "es-CL"
    );

  const periodEndLabel =
    periodEndDate.toLocaleDateString(
      "es-CL"
    );

  return (
    <div className="min-h-screen bg-[#f2f1ef] px-3 pb-[calc(112px+env(safe-area-inset-bottom))] pt-[72px] sm:px-5 sm:pt-[76px] lg:px-7 lg:py-7 lg:pb-7">
      <div className="mx-auto w-full max-w-[1680px]">
        {/* ======================================
            RESUMEN EJECUTIVO / PERÍODO
        ====================================== */}
        <header className="relative mb-4 overflow-hidden rounded-2xl border border-neutral-200 bg-white px-5 py-4 shadow-sm sm:px-6 sm:py-5 before:absolute before:inset-x-0 before:top-0 before:h-[3px] before:bg-gradient-to-r before:from-[#e45e59] before:via-[#ec4899] before:to-[#7625ff]">
          <div className="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
                LAMINATI · INTELIGENCIA DIGITAL
              </p>

              <h1 className="mt-2 text-[clamp(1.5rem,2.3vw,2rem)] font-semibold leading-none tracking-[-0.055em] text-neutral-950">
                Analytics
              </h1>

              <p className="mt-3 max-w-2xl text-xs leading-5 text-neutral-500">
                Tráfico, comportamiento, conversión y catálogo del sitio público.
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-neutral-400">
                <span>
                  {periodStartLabel} — {periodEndLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span>Sitio público</span>
                <span aria-hidden="true">·</span>
                <span>Geografía aproximada</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-1.5">
              {PERIOD_OPTIONS.map(
                (option) => {
                  const active =
                    days ===
                    option.value;

                  return (
                    <button
                      key={
                        option.value
                      }
                      type="button"
                      onClick={() =>
                        setDays(
                          option.value
                        )
                      }
                      className={`h-11 rounded-xl border px-3 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                        active
                          ? "border-black bg-black text-white"
                          : "border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 hover:text-black"
                      }`}
                      style={
                        active
                          ? {
                              color:
                                "#ffffff",
                            }
                          : undefined
                      }
                    >
                      {
                        option.label
                      }
                    </button>
                  );
                }
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                loadAnalytics()
              }
              disabled={loading}
              title="Actualizar datos"
              aria-label="Actualizar datos"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-xs font-semibold text-neutral-600 shadow-sm transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={`h-5 w-5 ${
                  loading
                    ? "animate-spin"
                    : ""
                }`}
                aria-hidden="true"
              >
                <path d="M20 11a8 8 0 1 0 2 5.3" />
                <path d="M20 4v7h-7" />
              </svg>
            </button>

            </div>
          </div>
        </header>

        {error ? (
          <div className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
            {error}
          </div>
        ) : null}

        {loading &&
        !data.overview ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {Array.from({
              length: 5,
            }).map(
              (_, index) => (
                <div
                  key={index}
                  className="h-[142px] animate-pulse rounded-2xl border border-black/[0.04] bg-white"
                />
              )
            )}
          </div>
        ) : (
          <>
            {/* ======================================
                KPIs PRINCIPALES
            ====================================== */}
            <section>
              <div className="mb-3 flex items-end justify-between gap-4 px-1">
                <div>
                  <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                    Resumen ejecutivo
                  </p>
                  <h2 className="mt-1 text-base font-semibold tracking-[-0.03em] text-neutral-950">
                    Indicadores principales
                  </h2>
                </div>

                <p className="hidden text-[10px] text-neutral-400 md:block">
                  {days === 1
                    ? "Período seleccionado: Hoy"
                    : `Período seleccionado: ${days} días`}
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
                <KpiCard
                  label="Visitas reales"
                  icon="sessions" featured
                  value={formatMetric(
                    metrics.humanSessions
                  )}
                  helper="Sesiones humanas consideradas válidas."
                  accent="#111111"
                />

                <KpiCard
                  label="Páginas vistas"
                  icon="pages"
                  value={formatMetric(
                    metrics.pageViews
                  )}
                  helper="Navegación generada por sesiones reales."
                  accent="#E4AA25"
                />

                <KpiCard
                  label="Chile"
                  icon="pin"
                  value={formatMetric(
                    metrics.chileSessions
                  )}
                  helper={`${formatPercent(
                    safePercent(
                      metrics.chileSessions,
                      metrics.humanSessions
                    )
                  )} de las visitas reales.`}
                  accent="#7A1F8A"
                />

                <KpiCard
                  label="Internacional"
                  icon="globe"
                  value={formatMetric(
                    metrics.internationalSessions
                  )}
                  helper={`${formatPercent(
                    safePercent(
                      metrics.internationalSessions,
                      metrics.humanSessions
                    )
                  )} de las visitas reales.`}
                  accent="#55A9A3"
                />

                <KpiCard
                  label="Bots filtrados"
                  icon="shield"
                  value={formatMetric(
                    metrics.suspectedBotSessions
                  )}
                  helper="Tráfico automatizado excluido del análisis."
                  accent="#C7423A"
                />
              </div>


            </section>

            {/* ======================================
                TIEMPO REAL
            ====================================== */}
            <section className="mt-5 overflow-hidden rounded-2xl border border-black/[0.055] bg-white shadow-[0_8px_30px_rgba(0,0,0,0.035)] sm:mt-6 sm:rounded-2xl sm:shadow-[0_1px_2px_rgba(0,0,0,0.025)]">
              <div className="grid xl:grid-cols-[1.05fr_0.78fr_1.15fr]">
                <div className="border-b border-black/[0.05] px-4 py-4 sm:px-5 sm:py-4 xl:border-b-0 xl:border-r">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="relative flex h-3 w-3">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-40" />
                          <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
                        </span>

                        <p className="text-[9px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                          Tiempo real
                        </p>

                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[9px] font-semibold text-emerald-700">
                          En vivo
                        </span>
                      </div>

                      <h2 className="mt-3 text-[28px] font-semibold leading-[1.02] tracking-[-0.05em] text-neutral-950 sm:text-2xl xl:text-xl">
                        Visitantes conectados
                      </h2>

                      <p className="mt-2 max-w-[340px] text-[12px] leading-5 text-neutral-500 sm:text-[10px]">
                        Sesiones activas durante los últimos 90 segundos.
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex min-w-0 items-end gap-4 sm:gap-5">
                    <div>
                      <p className="text-5xl font-semibold leading-none tracking-tight text-emerald-700 tabular-nums">
                        {formatCount(
                          realtimeSummary.online
                        )}
                      </p>

                      <p className="mt-1 whitespace-nowrap text-[13px] font-medium text-neutral-600 sm:text-xs">
                        conectados ahora
                      </p>
                    </div>

                    <div className="mb-1 flex h-14 min-w-0 flex-1 items-end gap-1.5 overflow-hidden sm:h-12">
                      {realtimeActivity.map(
                        (
                          item,
                          index
                        ) => {
                          const value =
                            toNumber(
                              item.sessions
                            );

                          const height =
                            Math.max(
                              12,
                              Math.round(
                                (
                                  value /
                                  realtimeActivityMax
                                ) *
                                  100
                              )
                            );

                          return (
                            <span
                              key={
                                item.bucket_start ||
                                index
                              }
                              className="min-w-2 flex-1 rounded-t-md bg-emerald-300/80"
                              style={{
                                height:
                                  `${height}%`,
                              }}
                              title={`${formatCount(
                                value
                              )} sesiones`}
                            />
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-2 xl:grid-cols-2 2xl:grid-cols-4">
                    {[
                      [
                        "Chile",
                        realtimeSummary.chile,
                      ],
                      [
                        "Internacional",
                        realtimeSummary.international,
                      ],
                      [
                        "Desktop",
                        realtimeSummary.desktop,
                      ],
                      [
                        "Móvil",
                        realtimeSummary.mobile,
                      ],
                    ].map(
                      (
                        [
                          label,
                          value,
                        ]
                      ) => (
                        <div
                          key={
                            label
                          }
                          className="min-h-[64px] rounded-xl border border-black/[0.05] bg-[#faf9f7] px-4 py-4 sm:min-h-0 sm:rounded-xl sm:px-3.5 sm:py-3"
                        >
                          <p className="text-[8px] font-semibold uppercase tracking-[0.13em] text-neutral-400">
                            {
                              label
                            }
                          </p>
                          <p className="mt-1 text-lg font-semibold tracking-[-0.04em] text-neutral-950">
                            {formatCount(
                              value
                            )}
                          </p>
                        </div>
                      )
                    )}
                  </div>

                  {realtimeError ? (
                    <p className="mt-4 text-[10px] text-amber-700">
                      {realtimeError}
                    </p>
                  ) : null}
                </div>

                <div className="border-b border-black/[0.05] px-4 py-4 sm:px-5 sm:py-4 xl:border-b-0 xl:border-r">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                    Páginas activas ahora
                  </p>

                  <div className="mt-4 space-y-2">
                    {realtimePages.length ? (
                      realtimePages.map(
                        (
                          item,
                          index
                        ) => {
                          const pageMeta =
                            getRealtimePageMeta(
                              item.path ||
                              "/"
                            );

                          return (
                            <div
                              key={`${item.path}-${index}`}
                              title={
                                pageMeta.raw
                              }
                              className="group flex items-center justify-between gap-3 rounded-xl border border-black/[0.045] bg-[#faf9f7] px-3.5 py-3 transition-colors hover:bg-neutral-50 sm:rounded-[14px] sm:px-3 sm:py-2.5"
                            >
                              <div className="flex min-w-0 items-center gap-2.5">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] border border-emerald-100 bg-emerald-50 text-emerald-700 sm:h-7 sm:w-7 sm:rounded-[9px] sm:border-black/[0.055] sm:bg-white sm:text-neutral-500">
                                  <RealtimePageIcon />
                                </span>

                                <div className="min-w-0">
                                  <p className="truncate text-[13px] font-semibold text-neutral-900 sm:text-[10px]">
                                    {
                                      pageMeta.label
                                    }
                                  </p>

                                  <p className="mt-0.5 max-w-[245px] truncate text-[10px] text-neutral-400 sm:max-w-[220px] sm:text-[8px]">
                                    {
                                      pageMeta.context
                                    }
                                  </p>
                                </div>
                              </div>

                              <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full border border-black/[0.045] bg-white px-2 text-[9px] font-semibold text-neutral-700">
                                {formatCount(
                                  item.active
                                )}
                              </span>
                            </div>
                          );
                        }
                      )
                    ) : (
                      <p className="py-8 text-center text-[10px] text-neutral-400">
                        Sin páginas activas en este momento.
                      </p>
                    )}
                  </div>
                </div>

                <div className="px-4 py-4 sm:px-5 sm:py-4">
                  <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                    Actividad de visitantes recientes
                  </p>

                  <div className="mt-4 space-y-2.5 md:hidden">
                    {realtimeRecent.length ? (
                      realtimeRecent.map(
                        (
                          item,
                          index
                        ) => {
                          const pageMeta =
                            getRealtimePageMeta(
                              item.current_path ||
                              "/"
                            );

                          const clientLabel = [
                            item.os_name,
                            item.browser_name,
                          ]
                            .filter(Boolean)
                            .join(" · ");

                          return (
                            <div
                              key={`${item.current_path}-${item.last_seen_at}-${index}`}
                              className="rounded-xl border border-black/[0.05] bg-[#faf9f7] p-3.5"
                            >
                              <div className="flex items-center gap-3">
                                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-black/[0.05] bg-white text-neutral-800 shadow-[0_2px_8px_rgba(0,0,0,0.03)]">
                                  <RealtimeDeviceIcon
                                    deviceType={
                                      item.device_type
                                    }
                                    osName={
                                      item.os_name
                                    }
                                  />
                                </span>

                                <div className="min-w-0 flex-1">
                                  <div className="flex min-w-0 items-center justify-between gap-3">
                                    <p className="truncate text-[14px] font-semibold text-neutral-900">
                                      {clientLabel ||
                                        item.device_type ||
                                        "Dispositivo"}
                                    </p>

                                    <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[9px] font-medium text-neutral-500 shadow-sm">
                                      {formatSecondsAgo(
                                        item.seconds_ago
                                      )}
                                    </span>
                                  </div>

                                  <div
                                    className="mt-1.5 flex min-w-0 items-center gap-2"
                                    title={
                                      pageMeta.raw
                                    }
                                  >
                                    <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />

                                    <div className="min-w-0">
                                      <p className="truncate text-[12px] font-medium text-neutral-700">
                                        {
                                          pageMeta.label
                                        }
                                      </p>
                                      <p className="truncate text-[9px] text-neutral-400">
                                        {
                                          pageMeta.context
                                        }
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        }
                      )
                    ) : (
                      <p className="py-8 text-center text-[10px] text-neutral-400">
                        No hay visitantes activos en este momento.
                      </p>
                    )}
                  </div>

                  <div className="mt-4 hidden overflow-x-auto md:block">
                    <table className="w-full min-w-[430px] border-collapse">
                      <thead>
                        <tr className="border-b border-black/[0.06] text-left">
                          <th className="pb-2 text-[8px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
                            Página actual
                          </th>
                          <th className="pb-2 text-[8px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
                            Dispositivo
                          </th>
                          <th className="pb-2 text-right text-[8px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
                            Última actividad
                          </th>
                        </tr>
                      </thead>

                      <tbody>
                        {realtimeRecent.length ? (
                          realtimeRecent.map(
                            (
                              item,
                              index
                            ) => (
                              <tr
                                key={`${item.current_path}-${item.last_seen_at}-${index}`}
                                className="border-b border-black/[0.04] last:border-b-0"
                              >
                                <td className="py-2.5 pr-3">
                                  {(() => {
                                    const pageMeta =
                                      getRealtimePageMeta(
                                        item.current_path ||
                                        "/"
                                      );

                                    return (
                                      <div
                                        className="flex min-w-0 items-center gap-2"
                                        title={
                                          pageMeta.raw
                                        }
                                      >
                                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />

                                        <div className="min-w-0">
                                          <p className="max-w-[210px] truncate text-[10px] font-medium text-neutral-700">
                                            {
                                              pageMeta.label
                                            }
                                          </p>

                                          <p className="mt-0.5 max-w-[210px] truncate text-[8px] text-neutral-400">
                                            {
                                              pageMeta.context
                                            }
                                          </p>
                                        </div>
                                      </div>
                                    );
                                  })()}
                                </td>

                                <td className="py-2.5 pr-3">
                                  <div className="flex items-center gap-2">
                                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] border border-black/[0.055] bg-neutral-50 text-neutral-600">
                                      <RealtimeDeviceIcon
                                        deviceType={
                                          item.device_type
                                        }
                                        osName={
                                          item.os_name
                                        }
                                      />
                                    </span>

                                    <div className="min-w-0">
                                      <p className="text-[10px] font-medium capitalize text-neutral-700">
                                        {
                                          item.device_type ||
                                          "—"
                                        }
                                      </p>

                                      <p className="mt-0.5 max-w-[150px] truncate text-[8px] text-neutral-400">
                                        {[
                                          item.os_name,
                                          item.browser_name,
                                        ]
                                          .filter(
                                            Boolean
                                          )
                                          .join(
                                            " · "
                                          ) ||
                                          "Sin identificar"}
                                      </p>
                                    </div>
                                  </div>
                                </td>

                                <td className="py-2.5 text-right text-[10px] font-medium text-neutral-500">
                                  {formatSecondsAgo(
                                    item.seconds_ago
                                  )}
                                </td>
                              </tr>
                            )
                          )
                        ) : (
                          <tr>
                            <td
                              colSpan={3}
                              className="py-10 text-center text-[10px] text-neutral-400"
                            >
                              No hay visitantes activos en este momento.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </section>

            <section className="mt-5">
              <h2 className="mb-2 px-1 text-base font-semibold text-neutral-950">Rendimiento y conversión</h2>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryMetric
                  label="Inicio de checkout"
                  icon="checkout"
                  value={formatPercent(
                    checkoutRate
                  )}
                  helper={`${formatCount(
                    metrics.checkoutStarts
                  )} inicios registrados`}
                />

                <SummaryMetric
                  label="CTR producto"
                  icon="products" accent="#7A1F8A"
                  value={formatPercent(
                    productCtr
                  )}
                  helper={`${formatCount(
                    metrics.productClicks
                  )} clicks en productos`}
                />

                <SummaryMetric
                  label="Éxito búsqueda"
                  icon="search" accent="#059669"
                  value={formatPercent(
                    searchSuccess
                  )}
                  helper={`${formatCount(
                    metrics.searches
                  )} búsquedas registradas`}
                />

                <SummaryMetric
                  label="WhatsApp"
                  icon="message" accent="#059669"
                  value={formatCount(
                    metrics.whatsapp
                  )}
                  helper="Interacciones comerciales"
                />
              </div>
            </section>

            {/* ======================================
                01 · TRÁFICO
            ====================================== */}
            <div className="mt-6">
              <DashboardCard
                eyebrow="01 · Tráfico del sitio"
                title="Visitas por día"
                description="Evolución diaria de sesiones humanas, origen geográfico y tráfico automatizado filtrado."
                action={
                  <span className="rounded-full bg-neutral-100 px-3 py-2 text-[10px] font-semibold text-neutral-500">
                    Diaria
                  </span>
                }
              >
                <div className="h-[340px] w-full lg:h-[400px]">
                  <ResponsiveContainer
                    width="100%"
                    height="100%"
                  >
                    <LineChart
                      data={
                        timeline
                      }
                      margin={{
                        top: 12,
                        right: 18,
                        left: -8,
                        bottom: 0,
                      }}
                    >
                      <CartesianGrid
                        vertical={
                          false
                        }
                        stroke="#eceae7"
                        strokeDasharray="3 5"
                      />

                      <XAxis
                        dataKey="label"
                        axisLine={
                          false
                        }
                        tickLine={
                          false
                        }
                        tick={{
                          fill: "#9a9a9a",
                          fontSize: 10,
                        }}
                        interval={
                          days === 1
                            ? 0
                            : days === 7
                              ? 0
                              : days === 15
                                ? 1
                                : 4
                        }
                        minTickGap={
                          12
                        }
                      />

                      <YAxis
                        allowDecimals={
                          false
                        }
                        axisLine={
                          false
                        }
                        tickLine={
                          false
                        }
                        tick={{
                          fill: "#9a9a9a",
                          fontSize: 10,
                        }}
                      />

                      <Tooltip
                        content={
                          <ChartTooltip />
                        }
                      />

                      <Line
                        type="monotone"
                        dataKey="sessions"
                        name="Visitas reales"
                        stroke="#111111"
                        strokeWidth={2.4}
                        dot={false}
                        activeDot={{ r: 4, fill: "#111111" }}
                      />

                      <Line
                        type="monotone"
                        dataKey="chileSessions"
                        name="Chile"
                        stroke="#7A1F8A"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4, fill: "#7A1F8A" }}
                      />

                      <Line
                        type="monotone"
                        dataKey="internationalSessions"
                        name="Internacional"
                        stroke="#55A9A3"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4, fill: "#55A9A3" }}
                      />

                      <Line
                        type="monotone"
                        dataKey="suspectedBotSessions"
                        name="Bots filtrados"
                        stroke="#C7423A"
                        strokeWidth={1.6}
                        strokeDasharray="5 5"
                        dot={false}
                        activeDot={{ r: 4, fill: "#C7423A" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-6 border-t border-neutral-100 pt-4">
                  <div className="flex items-center gap-2 text-[10px] text-neutral-500">
                    <span className="h-2.5 w-2.5 rounded-full bg-neutral-950" />
                    Visitas reales
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-neutral-500">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#7A1F8A]" />
                    Chile
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-neutral-500">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#55A9A3]" />
                    Internacional
                  </div>

                  <div className="flex items-center gap-2 text-[10px] text-neutral-500">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#C7423A]" />
                    Bots filtrados
                  </div>
                </div>
              </DashboardCard>
            </div>

            {/* ======================================
                02 · CONVERSIÓN
            ====================================== */}
            <section className="mt-6 grid gap-5 xl:grid-cols-[.78fr_1.22fr]">
              <DashboardCard
                eyebrow="02 · Negocio"
                title="Conversión comercial"
                description="Cómo avanzan las visitas desde el sitio hasta la creación de un pedido."
              >
                <Funnel
                  sessions={
                    metrics.sessions
                  }
                  productViews={
                    metrics.productViews
                  }
                  checkoutStarts={
                    metrics.checkoutStarts
                  }
                  ordersCreated={
                    metrics.ordersCreated
                  }
                />

                <div className="mt-7 grid grid-cols-2 gap-3 rounded-2xl bg-[#f7f6f4] p-4">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      WhatsApp
                    </p>
                    <p className="mt-1.5 text-xl font-semibold tracking-[-0.04em] text-neutral-900">
                      {formatCount(
                        metrics.whatsapp
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      Búsquedas
                    </p>
                    <p className="mt-1.5 text-xl font-semibold tracking-[-0.04em] text-neutral-900">
                      {formatCount(
                        metrics.searches
                      )}
                    </p>
                  </div>
                </div>
              </DashboardCard>

              <DashboardCard
                eyebrow="03 · Catálogo"
                title="Productos con mayor interés"
                description="Vistas, clicks, búsquedas y señales comerciales de los productos con mayor interés del período."
              >
                {productChart.length ? (
                  <div className="h-[340px]">
                    <ResponsiveContainer
                      width="100%"
                      height="100%"
                    >
                      <BarChart
                        data={
                          productChart
                        }
                        layout="vertical"
                        margin={{
                          top: 4,
                          right: 10,
                          left: 14,
                          bottom: 4,
                        }}
                      >
                        <CartesianGrid
                          horizontal={
                            false
                          }
                          stroke="#efede9"
                          strokeDasharray="3 5"
                        />

                        <XAxis
                          type="number"
                          allowDecimals={
                            false
                          }
                          axisLine={
                            false
                          }
                          tickLine={
                            false
                          }
                          tick={{
                            fill: "#9a9a9a",
                            fontSize: 10,
                          }}
                        />

                        <YAxis
                          type="category"
                          dataKey="product"
                          width={92}
                          axisLine={
                            false
                          }
                          tickLine={
                            false
                          }
                          tick={{
                            fill: "#737373",
                            fontSize: 10,
                          }}
                        />

                        <Tooltip
                          content={
                            <ChartTooltip />
                          }
                        />

                        <Bar
                          dataKey="views"
                          name="Vistas"
                          fill="#6d4bc3"
                          radius={[
                            0,
                            6,
                            6,
                            0,
                          ]}
                          barSize={
                            10
                          }
                        />

                        <Bar
                          dataKey="clicks"
                          name="Clicks"
                          fill="#111111"
                          radius={[
                            0,
                            6,
                            6,
                            0,
                          ]}
                          barSize={
                            10
                          }
                        />

                        <Bar
                          dataKey="searchClicks"
                          name="Desde búsqueda"
                          fill="#a3a3a3"
                          radius={[
                            0,
                            6,
                            6,
                            0,
                          ]}
                          barSize={
                            10
                          }
                        />

                        <Bar
                          dataKey="whatsapp"
                          name="WhatsApp"
                          fill="#d4d4d4"
                          radius={[
                            0,
                            6,
                            6,
                            0,
                          ]}
                          barSize={
                            10
                          }
                        />
                      </BarChart>
                    </ResponsiveContainer>

                    <div className="mt-5 space-y-2 border-t border-neutral-100 pt-4">
                      {productChart.slice(0, 5).map((row) => (
                        <div
                          key={row.product}
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-xl bg-[#f7f6f4] px-3 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-neutral-900">
                              {row.product}
                            </p>
                            <p className="mt-1 text-[10px] text-neutral-400">
                              {formatCount(row.views)} vistas · {formatCount(row.clicks)} clicks · {formatCount(row.searchClicks)} desde búsqueda · {formatCount(row.whatsapp)} WhatsApp
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-[9px] uppercase tracking-[0.12em] text-neutral-400">
                              Score
                            </p>
                            <p className="text-sm font-semibold text-neutral-900">
                              {formatCount(row.score)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <EmptyState
                    message="Todavía no hay actividad de productos para este período."
                    compact
                  />
                )}
              </DashboardCard>
            </section>

            <div className="mt-6">
              <DashboardCard
                eyebrow="03.1 · Productos"
                title="Productos más clickeados"
                description="Ranking según clicks reales del período seleccionado. Compara vistas, sesiones, búsquedas y contactos por WhatsApp."
                action={
                  <div className="flex shrink-0 items-center gap-3 rounded-xl border border-black/[0.06] bg-[#f7f6f4] px-3.5 py-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-neutral-600">
                      <svg
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                        aria-hidden="true"
                      >
                        <rect
                          x="3"
                          y="5"
                          width="18"
                          height="16"
                          rx="2.5"
                        />
                        <path d="M8 3v4M16 3v4M3 10h18" />
                      </svg>
                    </span>

                    <div>
                      <p className="text-[8px] font-semibold uppercase tracking-[0.12em] text-neutral-400">
                        Período
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold text-neutral-800">
                        {formatAnalyticsPeriod(
                          days
                        )}
                      </p>
                    </div>
                  </div>
                }
              >
                {mostClickedProducts.length ? (
                  <div className="space-y-3">
                    {mostClickedProducts[0] ? (
                      <article className="overflow-hidden rounded-2xl border border-emerald-600/15 bg-gradient-to-r from-emerald-50/70 via-white to-white shadow-[0_4px_18px_rgba(16,185,129,0.06)]">
                        <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(420px,1fr)] lg:items-center">
                          <div className="flex min-w-0 items-center gap-4">
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
                              <span className="text-lg font-semibold">
                                #1
                              </span>
                            </div>

                            <div className="min-w-0">
                              <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                                {mostClickedProducts[0].code}
                              </p>

                              <h3 className="mt-1 truncate text-lg font-semibold tracking-[-0.035em] text-neutral-950 sm:text-xl">
                                {mostClickedProducts[0].name}
                              </h3>

                              <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-[10px] font-semibold text-emerald-700 shadow-sm">
                                <ProductMetricIcon
                                  type="clicks"
                                  className="h-3.5 w-3.5"
                                />
                                {formatCount(
                                  mostClickedProducts[0].clicks
                                )}{" "}
                                {mostClickedProducts[0].clicks === 1
                                  ? "click"
                                  : "clicks"}
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 rounded-xl border border-black/[0.04] bg-white/80 p-3 sm:grid-cols-4">
                            <ProductMetric
                              type="views"
                              label="Vistas"
                              value={
                                mostClickedProducts[0].views
                              }
                              featured
                            />
                            <ProductMetric
                              type="sessions"
                              label="Sesiones"
                              value={
                                mostClickedProducts[0].uniqueSessions
                              }
                              featured
                            />
                            <ProductMetric
                              type="search"
                              label="Búsquedas"
                              value={
                                mostClickedProducts[0].searchClicks
                              }
                              featured
                            />
                            <ProductMetric
                              type="whatsapp"
                              label="WhatsApp"
                              value={
                                mostClickedProducts[0].whatsapp
                              }
                              featured
                            />
                          </div>
                        </div>
                      </article>
                    ) : null}

                    {mostClickedProducts.length > 1 ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        {mostClickedProducts
                          .slice(1)
                          .map(
                            (
                              row,
                              index
                            ) => (
                              <article
                                key={`${row.code}-${index + 1}`}
                                className="group rounded-xl border border-black/[0.055] bg-[#f7f6f4] p-4 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-black/[0.09] hover:shadow-[0_8px_22px_rgba(0,0,0,0.05)]"
                              >
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex min-w-0 gap-3">
                                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[13px] bg-neutral-900 text-[11px] font-semibold text-white">
                                      #{index + 2}
                                    </div>

                                    <div className="min-w-0">
                                      <p className="text-[9px] font-semibold uppercase tracking-[0.13em] text-neutral-500">
                                        {row.code}
                                      </p>
                                      <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-5 tracking-[-0.02em] text-neutral-950">
                                        {row.name}
                                      </h3>
                                    </div>
                                  </div>

                                  <div className="shrink-0 rounded-[13px] bg-white px-3 py-2 text-right shadow-sm">
                                    <div className="flex items-center gap-1.5 text-neutral-500">
                                      <ProductMetricIcon
                                        type="clicks"
                                        className="h-3.5 w-3.5"
                                      />
                                      <span className="text-[8px] font-semibold uppercase tracking-[0.1em]">
                                        Clicks
                                      </span>
                                    </div>
                                    <p className="mt-1 text-lg font-semibold leading-none text-emerald-700">
                                      {formatCount(
                                        row.clicks
                                      )}
                                    </p>
                                  </div>
                                </div>

                                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-black/[0.055] pt-3 sm:grid-cols-4">
                                  <ProductMetric
                                    type="views"
                                    label="Vistas"
                                    value={
                                      row.views
                                    }
                                  />
                                  <ProductMetric
                                    type="sessions"
                                    label="Sesiones"
                                    value={
                                      row.uniqueSessions
                                    }
                                  />
                                  <ProductMetric
                                    type="search"
                                    label="Búsquedas"
                                    value={
                                      row.searchClicks
                                    }
                                  />
                                  <ProductMetric
                                    type="whatsapp"
                                    label="WhatsApp"
                                    value={
                                      row.whatsapp
                                    }
                                  />
                                </div>
                              </article>
                            )
                          )}
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <EmptyState
                    message="Todavía no hay clicks de producto registrados para este período."
                    compact
                  />
                )}
              </DashboardCard>
            </div>

            {/* ======================================
                04 · COLECCIONES / BÚSQUEDAS
            ====================================== */}
            <section className="mt-6 grid gap-5 xl:grid-cols-2">
              <DashboardCard
                eyebrow="04 · Colecciones"
                title="Interés por colección"
                description="Vistas y clicks acumulados por colección."
              >
                <RankingBars
                  rows={
                    collectionRows
                  }
                  labelKey="label"
                  valueKey="views"
                  secondaryKey="clicks"
                  emptyMessage="Todavía no hay actividad de colecciones."
                />

                {collectionRows.length ? (
                  <div className="mt-6 flex flex-wrap gap-5 border-t border-neutral-100 pt-4">
                    <span className="flex items-center gap-2 text-[10px] text-neutral-400">
                      <span className="h-2.5 w-2.5 rounded-full bg-neutral-900" />
                      Vistas
                    </span>
                    <span className="flex items-center gap-2 text-[10px] text-neutral-400">
                      <span className="h-2.5 w-2.5 rounded-full bg-neutral-400" />
                      Clicks
                    </span>
                  </div>
                ) : null}
              </DashboardCard>

              <DashboardCard
                eyebrow="05 · Búsqueda"
                title="Búsquedas internas"
                description="Términos utilizados y búsquedas que no entregaron resultados."
              >
                <RankingBars
                  rows={
                    searchRows
                  }
                  labelKey="label"
                  valueKey="searches"
                  secondaryKey="noResults"
                  emptyMessage="Todavía no hay búsquedas registradas."
                />

                <div className="mt-6 grid grid-cols-3 gap-3 border-t border-neutral-100 pt-5">
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.15em] text-neutral-400">
                      Búsquedas
                    </p>
                    <p className="mt-1 text-lg font-semibold text-neutral-900">
                      {formatCount(
                        metrics.searches
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] uppercase tracking-[0.15em] text-neutral-400">
                      Sin resultado
                    </p>
                    <p className="mt-1 text-lg font-semibold text-neutral-900">
                      {formatCount(
                        metrics.noResults
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-[9px] uppercase tracking-[0.15em] text-neutral-400">
                      Éxito
                    </p>
                    <p className="mt-1 text-lg font-semibold text-neutral-900">
                      {formatPercent(
                        searchSuccess
                      )}
                    </p>
                  </div>
                </div>
              </DashboardCard>
            </section>

            {/* ======================================
                06 · AUDIENCIA
            ====================================== */}
            <section className="mt-6 grid gap-5 xl:grid-cols-3">
              <DashboardCard
                eyebrow="06 · Audiencia"
                title="Dispositivos"
                description="Distribución de sesiones reales."
              >
                <DeviceDonut
                  rows={devices}
                />
              </DashboardCard>

              <DashboardCard
                eyebrow="07 · Adquisición"
                title="Origen del tráfico"
                description="Fuente detectada al iniciar la sesión."
              >
                <RankingBars
                  rows={sourceRows}
                  labelKey="label"
                  valueKey="value"
                  emptyMessage="Todavía no hay fuentes de tráfico."
                  maxItems={6}
                  colors={LAMINATI_CHART_COLORS}
                />
              </DashboardCard>

              <DashboardCard
                eyebrow="08 · Geografía"
                title="Chile vs internacional"
                description="Distribución de las sesiones consideradas reales."
              >
                <RankingBars
                  rows={[
                    {
                      label: "Chile",
                      value: metrics.chileSessions,
                    },
                    {
                      label: "Internacional",
                      value: metrics.internationalSessions,
                    },
                  ]}
                  labelKey="label"
                  valueKey="value"
                  emptyMessage="Todavía no hay información geográfica."
                  maxItems={2}
                  colors={["#7A1F8A", "#55A9A3"]}
                />
              </DashboardCard>
            </section>

            <section className="mt-6 grid gap-5 xl:grid-cols-3">
              <DashboardCard
                eyebrow="09 · Países"
                title="Visitas por país"
                description="País detectado para sesiones no marcadas como bot."
              >
                <RankingBars
                  rows={countries}
                  labelKey="label"
                  valueKey="value"
                  emptyMessage="Todavía no hay visitas por país."
                  maxItems={8}
                  colors={LAMINATI_CHART_COLORS}
                />
              </DashboardCard>

              <DashboardCard
                eyebrow="10 · Chile"
                title="Visitas por región"
                description="Distribución de las sesiones chilenas."
              >
                <RankingBars
                  rows={chileRegions}
                  labelKey="label"
                  valueKey="value"
                  emptyMessage="Todavía no hay visitas regionales."
                  maxItems={8}
                  colors={LAMINATI_CHART_COLORS}
                />
              </DashboardCard>

              <DashboardCard
                eyebrow="11 · Chile"
                title="Comuna o ciudad"
                description="Ubicación aproximada. Santiago puede representar una ubicación genérica de RM."
              >
                <LocationList
                  rows={chileLocations}
                  colors={LAMINATI_CHART_COLORS}
                />
              </DashboardCard>
            </section>


            {/* ======================================
                12 · EXPERIENCIA DEL SITIO
            ====================================== */}
            <div className="mt-6">
              <FeedbackAnalyticsCard
                days={days}
              />
            </div>

            {/* ======================================
                13 · VISITANTES ANÓNIMOS
            ====================================== */}
            <div className="mt-6">
              <DashboardCard
                eyebrow="13 · Intención por visitante"
                title="Visitantes anónimos"
                description="Sesiones técnicas anónimas ordenadas por interés. Permite saber qué productos fueron vistos o clickeados sin identificar personalmente al visitante."
                action={
                  <span className="rounded-full bg-neutral-100 px-3 py-2 text-[10px] font-semibold text-neutral-500">
                    {formatCount(visitors.length)} sesiones
                  </span>
                }
              >
                <AnonymousVisitorsPanel
                  visitors={visitors}
                  selectedVisitorId={selectedVisitorId}
                  visitorDetail={visitorDetail}
                  detailLoading={visitorDetailLoading}
                  onSelect={handleSelectVisitor}
                />
              </DashboardCard>
            </div>

            {/* ======================================
                14 · INDICADORES DERIVADOS
            ====================================== */}
            <div className="mt-6">
              <DashboardCard
                eyebrow="14 · Lectura rápida"
                title="Indicadores comerciales"
                description="Relaciones útiles para interpretar el comportamiento del período."
              >
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-black/[0.05] bg-[#f7f6f4] p-5">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      Click / vista producto
                    </p>
                    <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-neutral-950">
                      {formatPercent(
                        productCtr
                      )}
                    </p>
                    <p className="mt-2 text-[10px] leading-4 text-neutral-400">
                      Clicks respecto de vistas de producto.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-black/[0.05] bg-[#f7f6f4] p-5">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      Sesión → checkout
                    </p>
                    <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-neutral-950">
                      {formatPercent(
                        checkoutRate
                      )}
                    </p>
                    <p className="mt-2 text-[10px] leading-4 text-neutral-400">
                      Sesiones que avanzaron al checkout.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-black/[0.05] bg-[#f7f6f4] p-5">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      Éxito búsqueda
                    </p>
                    <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-neutral-950">
                      {formatPercent(
                        searchSuccess
                      )}
                    </p>
                    <p className="mt-2 text-[10px] leading-4 text-neutral-400">
                      Búsquedas sin término fallido.
                    </p>
                  </div>

                  <div className="rounded-2xl bg-black p-5 text-white">
                    <p className="text-[9px] uppercase tracking-[0.16em] text-white/45">
                      Conversión final
                    </p>
                    <p className="mt-2 text-3xl font-semibold tracking-[-0.05em] text-white">
                      {formatPercent(
                        metrics.conversion
                      )}
                    </p>
                    <p className="mt-2 text-[10px] leading-4 text-white/45">
                      Pedidos creados respecto de sesiones.
                    </p>
                  </div>
                </div>
              </DashboardCard>
            </div>

            <footer className="mt-5 flex flex-col gap-1 px-1 text-[10px] text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
              <span>
                Analytics interno · últimos{" "}
                {days} días
              </span>

              <span>
                {updatedAt
                  ? `Actualizado ${updatedAt.toLocaleString(
                      "es-CL"
                    )}`
                  : ""}
              </span>
            </footer>
          </>
        )}
      </div>
    </div>
  );
}

"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { apiRequest } from "@/services/api";

const PAGE_SIZE = 20;

function money(value) {
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function integer(value) {
  return new Intl.NumberFormat("es-CL", {
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function dateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("es-CL", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Santiago",
  }).format(date);
}

function dateInputLabel(value, emptyLabel) {
  if (!value) return emptyLabel;

  const [year, month, day] = String(value).split("-");

  if (!year || !month || !day) {
    return emptyLabel;
  }

  return `${day}/${month}/${year}`;
}

function documentLabel(value) {
  if (value === "FACTURA") {
    return "Factura";
  }

  if (value === "BOLETA") {
    return "Boleta";
  }

  return value || "Documento";
}

function sourceLabel(value) {
  return value === "LAMINATIWORD"
    ? "Laminatiword"
    : "Relbase";
}

function siiLabel(document) {
  const status = String(
    document?.sii_status || ""
  )
    .trim()
    .toLowerCase();

  if (status === "accepted") {
    return "Aceptado";
  }

  if (
    status === "cancel" ||
    status === "cancelled"
  ) {
    return "Anulado";
  }

  if (status === "rejected") {
    return "Rechazado";
  }

  return (
    document?.sii_status_name ||
    document?.sii_status ||
    "Sin estado"
  );
}

function Icon({ name, className = "h-4 w-4" }) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className,
    "aria-hidden": true,
  };

  if (name === "building") {
    return <svg {...common}><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M10 21v-3h4v3"/></svg>;
  }
  if (name === "shield") {
    return <svg {...common}><path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z"/><path d="m9 12 2 2 4-4"/></svg>;
  }
  if (name === "copy") {
    return <svg {...common}><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>;
  }
  if (name === "eye") {
    return <svg {...common}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>;
  }

  if (name === "search") {
    return (
      <svg {...common}>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </svg>
    );
  }

  if (name === "calendar") {
    return (
      <svg {...common}>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </svg>
    );
  }

  if (name === "refresh") {
    return (
      <svg {...common}>
        <path d="M20 11a8 8 0 1 0 1 4" />
        <path d="M20 4v7h-7" />
      </svg>
    );
  }

  if (name === "invoice") {
    return (
      <svg {...common}>
        <path d="M6 3h9l3 3v15H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v4h4M8 11h8M8 15h5" />
      </svg>
    );
  }

  if (name === "receipt") {
    return (
      <svg {...common}>
        <path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z" />
        <path d="M9 8h6M9 12h6M9 16h4" />
      </svg>
    );
  }

  if (name === "check") {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </svg>
    );
  }

  if (name === "database") {
    return (
      <svg {...common}>
        <ellipse cx="12" cy="5" rx="8" ry="3" />
        <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
        <path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
      </svg>
    );
  }

  if (name === "arrow-left") {
    return (
      <svg {...common}>
        <path d="m15 18-6-6 6-6" />
      </svg>
    );
  }

  if (name === "arrow-right") {
    return (
      <svg {...common}>
        <path d="m9 18 6-6-6-6" />
      </svg>
    );
  }

  if (name === "external") {
    return (
      <svg {...common}>
        <path d="M14 5h5v5M10 14 19 5" />
        <path d="M19 13v6H5V5h6" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4M12 16h.01" />
    </svg>
  );
}

function SummaryCard({
  icon,
  iconClass,
  title,
  value,
  helper,
}) {
  return (
    <article className="min-w-0 rounded-[22px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <div className="flex min-w-0 items-center justify-between gap-2">
        <p className="min-w-0 text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-500">{title}</p>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
      </div>
      <p className={`mt-2 break-words font-semibold tracking-tight tabular-nums text-black ${title === "Total emitido" ? "text-xl 2xl:text-lg" : "text-3xl"}`}>{value}</p>
      <p className="mt-1 text-xs text-neutral-500">{helper}</p>
    </article>
  );
}

function Pill({ kind = "neutral", children }) {
  const classes = {
    neutral:
      "border-neutral-200 bg-neutral-50 text-neutral-600",
    success:
      "border-emerald-100 bg-emerald-50 text-emerald-700",
    danger:
      "border-rose-100 bg-rose-50 text-rose-700",
    warning:
      "border-amber-100 bg-amber-50 text-amber-700",
    info:
      "border-blue-100 bg-blue-50 text-blue-700",
    dark: "border-black bg-black text-white",
  };

  return (
    <span
      className={`inline-flex min-h-7 items-center rounded-full border px-2.5 py-1 text-[10px] font-semibold ${classes[kind] || classes.neutral}`}
    >
      {children}
    </span>
  );
}

function sourcePillKind(source) {
  return source === "LAMINATIWORD"
    ? "dark"
    : "info";
}

function siiPillKind(document) {
  const status = String(
    document?.sii_status || ""
  ).toLowerCase();

  if (status === "accepted") {
    return "success";
  }

  if (
    status === "cancel" ||
    status === "cancelled"
  ) {
    return "neutral";
  }

  if (status === "rejected") {
    return "danger";
  }

  return "warning";
}

function DetailRow({ label, children }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <dt className="text-xs font-medium text-neutral-600">{label}</dt>
      <dd className="break-words text-sm font-semibold text-neutral-950">{children ?? "—"}</dd>
    </div>
  );
}

function DetailSection({ title, icon, children, className = "" }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 ${className}`}>
      <div className="mb-4 flex items-center gap-2.5 border-b border-neutral-100 pb-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-800">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <h3 className="text-sm font-semibold text-neutral-950">{title}</h3>
      </div>
      {children}
    </section>
  );
}

function relbaseDetailStatus(value) {
  const status = String(value || "").trim().toLowerCase();
  const labels = { paid: "Pagado", pending: "Pendiente", cancelled: "Anulado", cancel: "Anulado", rejected: "Rechazado", unpaid: "No pagado" };
  return { label: labels[status] || value || "Sin estado", kind: status === "paid" ? "success" : ["cancelled", "cancel", "rejected"].includes(status) ? "danger" : ["pending", "unpaid"].includes(status) ? "warning" : "neutral" };
}

function buildFilterParams({
  documentType,
  sourceSystem,
  siiStatus,
  from,
  to,
  search,
  page,
  includePagination = true,
}) {
  const params = new URLSearchParams();

  if (documentType !== "ALL") {
    params.set(
      "document_type",
      documentType
    );
  }

  if (sourceSystem !== "ALL") {
    params.set(
      "source_system",
      sourceSystem
    );
  }

  if (siiStatus !== "ALL") {
    params.set("sii_status", siiStatus);
  }

  if (from) params.set("from", from);
  if (to) params.set("to", to);
  if (search) params.set("search", search);

  if (includePagination) {
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));
  }

  return params.toString();
}

export default function TaxDocumentsHistoryPage() {
  const router = useRouter();

  const [documents, setDocuments] =
    useState([]);
  const [summary, setSummary] =
    useState(null);
  const [pagination, setPagination] =
    useState({
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      total_pages: 1,
    });

  const [documentType, setDocumentType] =
    useState("ALL");
  const [sourceSystem, setSourceSystem] =
    useState("ALL");
  const [siiStatus, setSiiStatus] =
    useState("ALL");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [selectedId, setSelectedId] =
    useState(null);
  const [detail, setDetail] = useState(null);
  const dialogRef = useRef(null);
  const [detailError, setDetailError] = useState("");
  const modalOpen = Boolean(selectedId);
  const [copyFeedback, setCopyFeedback] = useState("");
  useEffect(() => { setCopyFeedback(""); }, [selectedId]);

  async function copyDocumentIds() {
    if (!detail) return;
    const fields = [
      ["Track ID", detail.track_id],
      ["ID Relbase", detail.relbase_document_id],
      ["Orden Laminatiword", detail.order_number],
    ].filter(([, value]) => value != null && value !== "");
    if (!fields.length) return;
    try {
      await navigator.clipboard.writeText(fields.map(([label, value]) => `${label}: ${value}`).join("\n"));
      setCopyFeedback("Identificadores copiados.");
    } catch {
      setCopyFeedback("No fue posible copiar los identificadores.");
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [modalOpen]);

  const [loading, setLoading] =
    useState(true);
  const [detailLoading, setDetailLoading] =
    useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(query.trim());
      setPage(1);
      setSelectedId(null);
    }, 350);

    return () =>
      window.clearTimeout(timer);
  }, [query]);

  const filterState = useMemo(
    () => ({
      documentType,
      sourceSystem,
      siiStatus,
      from,
      to,
      search,
      page,
    }),
    [
      documentType,
      sourceSystem,
      siiStatus,
      from,
      to,
      search,
      page,
    ]
  );

  const handleApiError = useCallback(
    (requestError) => {
      if (requestError?.status === 401) {
        router.replace("/login");
        return;
      }

      setError(
        requestError?.message ||
          "No fue posible cargar el histórico tributario."
      );
    },
    [router]
  );

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");

      try {
        const listQuery = buildFilterParams(
          filterState
        );
        const summaryQuery = buildFilterParams({
          ...filterState,
          includePagination: false,
        });

        const [listResponse, summaryResponse] =
          await Promise.all([
            apiRequest(
              `/admin/integrations/relbase/dtes/history?${listQuery}`,
              { signal: controller.signal }
            ),
            apiRequest(
              `/admin/integrations/relbase/dtes/history/summary${
                summaryQuery
                  ? `?${summaryQuery}`
                  : ""
              }`,
              { signal: controller.signal }
            ),
          ]);

        if (!active) return;

        const nextDocuments =
          listResponse?.data?.documents || [];

        setDocuments(nextDocuments);
        setPagination(
          listResponse?.data?.pagination || {
            page,
            limit: PAGE_SIZE,
            total: 0,
            total_pages: 1,
          }
        );
        setSummary(
          summaryResponse?.data?.summary || null
        );

        setSelectedId((current) => {
          if (
            current &&
            nextDocuments.some(
              (item) =>
                item.relbase_document_id ===
                current
            )
          ) {
            return current;
          }

          return null;
        });
      } catch (requestError) {
        if (
          requestError?.name !==
          "AbortError"
        ) {
          handleApiError(requestError);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [filterState, handleApiError, page]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setDetailLoading(false);
      setDetailError("");
      return;
    }

    let active = true;
    const controller = new AbortController();

    async function loadDetail() {
      setDetailLoading(true);
      setDetail(null);
      setDetailError("");

      try {
        const response = await apiRequest(
          `/admin/integrations/relbase/dtes/history/${encodeURIComponent(
            selectedId
          )}`,
          { signal: controller.signal }
        );

        if (active) {
          setDetail(
            response?.data?.document || null
          );
        }
      } catch (requestError) {
        if (
          requestError?.name !==
          "AbortError"
        ) {
          if (active) {
            setDetailError(requestError?.message || "No fue posible cargar el documento.");
            if (requestError?.status === 401) handleApiError(requestError);
          }
        }
      } finally {
        if (active) {
          setDetailLoading(false);
        }
      }
    }

    loadDetail();

    return () => {
      active = false;
      controller.abort();
    };
  }, [selectedId, handleApiError]);

  const resetFilters = () => {
    setDocumentType("ALL");
    setSourceSystem("ALL");
    setSiiStatus("ALL");
    setFrom("");
    setTo("");
    setQuery("");
    setSearch("");
    setPage(1);
    setSelectedId(null);
  };

  const summaryValue = summary || {
    total_documents: 0,
    facturas: 0,
    boletas: 0,
    laminatiword: 0,
    relbase: 0,
    sii: {},
    amounts: {},
  };

  return (
    <main className="mx-auto w-full max-w-[1500px] px-4 py-6 text-neutral-950 sm:px-6 lg:px-8">
      <div>
        <div className="grid min-w-0 gap-5">
          <div className="min-w-0 space-y-5">
            <header className="overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,.05)]">
              <div className="h-[3px] bg-gradient-to-r from-red-400 via-pink-400 to-violet-600" />
              <div className="px-6 py-6 sm:px-7">
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
                Laminati · Backoffice
              </p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">
                Documentos tributarios
              </h1>
              <p className="mt-1 max-w-3xl text-sm text-neutral-500">
                Histórico consolidado de facturas y boletas emitidas desde Laminatiword y directamente desde Relbase.
              </p>

              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  ["ALL", "Todos"],
                  ["FACTURA", "Facturas"],
                  ["BOLETA", "Boletas"],
                ].map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setDocumentType(id);
                      setPage(1);
                      setSelectedId(null);
                    }}
                    className={`inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold transition ${
                      documentType === id
                        ? "bg-black !text-white"
                        : "border border-neutral-200 bg-white text-neutral-700 hover:border-black"
                    }`}
                  >
                    <Icon name={id === "FACTURA" ? "invoice" : id === "BOLETA" ? "receipt" : "database"} />
                    {label}
                  </button>
                ))}
              </div>
                          </div>
            </header>

            <section className="grid gap-3 grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4">
              <SummaryCard
                icon="database"
                iconClass="bg-neutral-100 text-neutral-700"
                title="Documentos"
                value={integer(
                  summaryValue.total_documents
                )}
                helper={`${integer(
                  summaryValue.laminatiword
                )} Laminatiword · ${integer(
                  summaryValue.relbase
                )} Relbase`}
              />
              <SummaryCard
                icon="invoice"
                iconClass="bg-blue-50 text-blue-600"
                title="Facturas"
                value={integer(
                  summaryValue.facturas
                )}
                helper="Factura electrónica · 33"
              />
              <SummaryCard
                icon="receipt"
                iconClass="bg-violet-50 text-violet-600"
                title="Boletas"
                value={integer(
                  summaryValue.boletas
                )}
                helper="Boleta electrónica · 39"
              />
              <SummaryCard
                icon="check"
                iconClass="bg-emerald-50 text-emerald-600"
                title="Total emitido"
                value={money(
                  summaryValue.amounts?.total
                )}
                helper={`${integer(
                  summaryValue.sii?.accepted
                )} aceptados por SII`}
              />
            </section>

            <section className="rounded-[26px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)] sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3 items-end">
                <label className="block min-w-0">
                  <span className="mb-2 block text-[11px] font-semibold text-neutral-700">
                    Buscar documentos
                  </span>
                  <span className="relative block">
                    <Icon
                      name="search"
                      className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500"
                    />
                    <input
                      value={query}
                      onChange={(event) =>
                        setQuery(event.target.value)
                      }
                      placeholder="Buscar folio, cliente, RUT u orden..."
                      className="h-11 w-full rounded-xl border border-neutral-200 bg-white pl-11 pr-4 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-black"
                    />
                  </span>
                </label>

                <label className="block min-w-0">
                  <span className="mb-2 block text-[11px] font-semibold text-neutral-700">
                    Origen
                  </span>
                  <select
                    value={sourceSystem}
                    onChange={(event) => {
                      setSourceSystem(
                        event.target.value
                      );
                      setPage(1);
                      setSelectedId(null);
                    }}
                    className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-800 outline-none transition focus:border-black"
                  >
                    <option value="ALL">
                      Todos los orígenes
                    </option>
                    <option value="LAMINATIWORD">
                      Laminatiword
                    </option>
                    <option value="RELBASE">
                      Relbase
                    </option>
                  </select>
                </label>

                <label className="block min-w-0">
                  <span className="mb-2 block text-[11px] font-semibold text-neutral-700">
                    Estado SII
                  </span>
                  <select
                    value={siiStatus}
                    onChange={(event) => {
                      setSiiStatus(
                        event.target.value
                      );
                      setPage(1);
                      setSelectedId(null);
                    }}
                    className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3.5 text-sm text-neutral-800 outline-none transition focus:border-black"
                  >
                    <option value="ALL">
                      Todos los estados
                    </option>
                    <option value="accepted">
                      Aceptado
                    </option>
                    <option value="cancel">
                      Anulado
                    </option>
                    <option value="rejected">
                      Rechazado
                    </option>
                  </select>
                </label>

                <div className="min-w-0 sm:col-span-2">
                  <span className="mb-2 block text-[11px] font-semibold text-neutral-700">
                    Rango de fechas
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="relative flex min-w-0 h-12 cursor-pointer items-center rounded-2xl border border-neutral-200 bg-white pl-10 pr-3 text-sm text-neutral-700 transition hover:border-neutral-300 focus-within:border-neutral-950 focus-within:ring-2 focus-within:ring-neutral-950/5">
                      <Icon
                        name="calendar"
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500"
                      />
                      <span
                        className={from ? "text-neutral-800" : "text-neutral-400"}
                      >
                        {dateInputLabel(from, "Desde")}
                      </span>
                      <input
                        type="date"
                        value={from}
                        onChange={(event) => {
                          setFrom(event.target.value);
                          setPage(1);
                          setSelectedId(null);
                        }}
                        aria-label="Fecha desde"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>

                    <label className="relative flex min-w-0 h-12 cursor-pointer items-center rounded-2xl border border-neutral-200 bg-white pl-10 pr-3 text-sm text-neutral-700 transition hover:border-neutral-300 focus-within:border-neutral-950 focus-within:ring-2 focus-within:ring-neutral-950/5">
                      <Icon
                        name="calendar"
                        className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500"
                      />
                      <span
                        className={to ? "text-neutral-800" : "text-neutral-400"}
                      >
                        {dateInputLabel(to, "Hasta")}
                      </span>
                      <input
                        type="date"
                        value={to}
                        onChange={(event) => {
                          setTo(event.target.value);
                          setPage(1);
                          setSelectedId(null);
                        }}
                        aria-label="Fecha hasta"
                        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                      />
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-neutral-200 bg-white px-4 text-sm font-semibold text-neutral-700 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-neutral-950 hover:text-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-950/5"
                >
                  <Icon
                    name="refresh"
                    className="h-4 w-4"
                  />
                  Limpiar filtros
                </button>
              </div>
            </section>

            <section className="overflow-hidden rounded-[26px] border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,.04)]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3 sm:px-5">
                <p className="text-xs text-neutral-400">
                  {integer(pagination.total)} documentos encontrados
                </p>
              </div>

              {error ? (
                <div className="border-b border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-700">
                  {error}
                </div>
              ) : null}

              {loading ? (
                <div className="p-10 text-center text-sm text-neutral-400">
                  Cargando documentos tributarios...
                </div>
              ) : documents.length === 0 ? (
                <div className="p-10 text-center text-sm text-neutral-400">
                  No hay documentos para los filtros seleccionados.
                </div>
              ) : (
                <>
                  <div className="grid gap-3 bg-[#f7f7f5] p-3 sm:p-4">
                    {documents.map((document) => {
                      const selected = selectedId === document.relbase_document_id;
                      const invoice = document.document_type === "FACTURA";
                      const selectDocument = () => {
                        setDetail(null);
                        setDetailError("");
                        setDetailLoading(true);
                        setSelectedId(document.relbase_document_id);
                      };
                      return (
                        <article key={document.id} className={`min-w-0 rounded-2xl border bg-white p-4 transition sm:p-5 ${selected ? "border-neutral-500 ring-1 ring-neutral-400" : "border-neutral-200 hover:border-neutral-400"}`}>
                          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
                            <div className="flex min-w-0 items-start gap-3">
                              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${invoice ? "bg-blue-50 text-blue-600" : "bg-violet-50 text-violet-600"}`}>
                                <Icon name={invoice ? "invoice" : "receipt"} className="h-6 w-6" />
                              </span>
                              <div className="min-w-0">
                                <button type="button" onClick={selectDocument} aria-haspopup="dialog" className="text-left text-sm font-semibold text-neutral-950 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                                  {documentLabel(document.document_type)} N° {document.folio || "—"}
                                </button>
                                <p className="mt-1 break-words text-[10px] text-neutral-500">SII {document.sii_code || "—"} · ID {document.relbase_document_id}</p>
                                <p className="mt-2 break-words text-sm font-medium text-neutral-900">{document.customer_name || (document.relbase_customer_id ? `Cliente Relbase #${document.relbase_customer_id}` : "Sin cliente asociado")}</p>
                                <p className="mt-1 break-words text-xs text-neutral-500">{document.customer_rut || document.order_number || "—"}</p>
                              </div>
                            </div>
                            <div className="min-w-0 space-y-2">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Origen</p>
                              <Pill kind={sourcePillKind(document.source_system)}>{sourceLabel(document.source_system)}</Pill>
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Estado SII</p>
                              <Pill kind={siiPillKind(document)}>{siiLabel(document)}</Pill>
                            </div>
                            <div className="min-w-0 sm:col-span-2 2xl:col-span-1 2xl:text-right">
                              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">Total documento</p>
                              <p className="mt-1 break-words text-xl font-semibold tabular-nums text-neutral-950">{money(document.total_amount)}</p>
                              <p className="mt-1 text-xs text-neutral-500">{dateTime(document.issued_at)}</p>
                            </div>
                          </div>
                          <div className="mt-4 flex items-center justify-end gap-2 border-t border-neutral-100 pt-3">
                            <button type="button" onClick={selectDocument} aria-haspopup="dialog" title="Ver detalle tributario" aria-label={`Ver detalle de ${documentLabel(document.document_type)} ${document.folio || ""}`} className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-black !text-white transition hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:ring-offset-2">
                              <Icon name="eye" className="h-5 w-5" />
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 px-4 py-4">
                    <p className="text-xs text-neutral-400">
                      Página {pagination.page} de {Math.max(
                        pagination.total_pages || 1,
                        1
                      )}
                    </p>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={page <= 1}
                        onClick={() => {
                          setPage((current) =>
                            Math.max(1, current - 1)
                          );
                          setSelectedId(null);
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-neutral-200 px-3 text-xs font-medium text-neutral-700 transition hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Icon
                          name="arrow-left"
                          className="h-3.5 w-3.5"
                        />
                        Anterior
                      </button>
                      <button
                        type="button"
                        disabled={
                          page >=
                          (pagination.total_pages || 1)
                        }
                        onClick={() => {
                          setPage((current) =>
                            current + 1
                          );
                          setSelectedId(null);
                        }}
                        className="inline-flex h-9 items-center gap-1 rounded-xl border border-neutral-200 px-3 text-xs font-medium text-neutral-700 transition hover:border-black disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Siguiente
                        <Icon
                          name="arrow-right"
                          className="h-3.5 w-3.5"
                        />
                      </button>
                    </div>
                  </div>
                </>
              )}
            </section>
          </div>

          <dialog
            ref={dialogRef}
            aria-labelledby="tax-detail-title"
            onCancel={(event) => { event.preventDefault(); setSelectedId(null); }}
            onClick={(event) => { if (event.target === event.currentTarget) setSelectedId(null); }}
            className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-[900px] overflow-hidden rounded-[26px] border border-neutral-200 bg-white p-0 text-neutral-950 shadow-2xl backdrop:bg-black/45"
          >
            <section className="flex max-h-[calc(90dvh-2px)] min-w-0 flex-col">
              <header className="flex shrink-0 items-start gap-3 border-b border-neutral-200 bg-white px-4 py-4 sm:items-center sm:px-6">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${detail?.document_type === "BOLETA" ? "bg-violet-50 text-violet-700" : "bg-blue-50 text-blue-700"}`}>
                  <Icon name={detail?.document_type === "BOLETA" ? "receipt" : "invoice"} className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-600">Detalle tributario</p>
                  <h2 id="tax-detail-title" className="mt-1 break-words text-xl font-semibold tracking-tight text-neutral-950 sm:text-2xl">
                    {detail ? `${documentLabel(detail.document_type)} N° ${detail.folio || "—"}` : "Detalle del documento"}
                  </h2>
                  {detail && <div className="mt-2 flex flex-wrap gap-2"><Pill kind={sourcePillKind(detail.source_system)}>{sourceLabel(detail.source_system)}</Pill><Pill kind={siiPillKind(detail)}>{siiLabel(detail)}</Pill></div>}
                </div>
                <button type="button" autoFocus onClick={() => setSelectedId(null)} aria-label="Cerrar detalle tributario" title="Cerrar" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-neutral-500">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
                </button>
              </header>
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#f7f7f5] p-4 sm:p-6">
                {detailLoading ? (
                  <div role="status" className="p-8 text-center text-sm text-neutral-600">Cargando detalle...</div>
                ) : detailError ? (
                  <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{detailError}</div>
                ) : detail ? (
                  <div className="space-y-4">
                    <section className="grid gap-4 rounded-2xl bg-neutral-950 p-5 text-white sm:grid-cols-[1.2fr_1fr] sm:items-center">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider !text-neutral-300">Total documento · CLP</p>
                        <p className="mt-2 break-words text-3xl font-semibold tracking-tight tabular-nums !text-white sm:text-4xl">{money(detail.total_amount)}</p>
                      </div>
                      <div className="grid min-w-0 grid-cols-2 gap-3 border-t border-white/20 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                        <div className="min-w-0"><p className="text-xs !text-neutral-300">Neto</p><p className="mt-1 break-words text-lg font-semibold tabular-nums !text-white">{money(detail.net_amount)}</p></div>
                        <div className="min-w-0"><p className="text-xs !text-neutral-300">IVA</p><p className="mt-1 break-words text-lg font-semibold tabular-nums !text-white">{money(detail.tax_amount)}</p></div>
                      </div>
                    </section>
                    <div className="grid gap-4 sm:grid-cols-[1.25fr_1fr]">
                      <DetailSection title="Información del cliente" icon="building">
                        <dl className="space-y-4">
                          <DetailRow label="Razón social">{detail.customer_name || "—"}</DetailRow>
                          <div className="grid gap-3 sm:grid-cols-2">
                            <DetailRow label="RUT">{detail.customer_rut || "—"}</DetailRow>
                            <DetailRow label="Fecha de emisión">{dateTime(detail.issued_at)}</DetailRow>
                          </div>
                        </dl>
                      </DetailSection>
                      <DetailSection title="Estado tributario" icon="shield">
                        <dl className="grid grid-cols-2 gap-3">
                          <DetailRow label="Estado Relbase"><Pill kind={relbaseDetailStatus(detail.relbase_status).kind}>{relbaseDetailStatus(detail.relbase_status).label}</Pill></DetailRow>
                          <DetailRow label="Estado SII"><Pill kind={siiPillKind(detail)}>{siiLabel(detail)}</Pill></DetailRow>
                        </dl>
                      </DetailSection>
                    </div>
                    <DetailSection title="Trazabilidad" icon="database">
                      <dl className="grid gap-4 sm:grid-cols-3">
                        <DetailRow label="Track ID">{detail.track_id || "—"}</DetailRow>
                        <DetailRow label="ID Relbase">{detail.relbase_document_id || "—"}</DetailRow>
                        <DetailRow label="Orden Laminatiword">{detail.order_number || "No asociado"}</DetailRow>
                      </dl>
                      <p className="mt-4 rounded-xl bg-neutral-50 p-3 text-xs leading-5 text-neutral-700">
                        {detail.source_detection === "LOCAL_RELBASE_DOCUMENT_ID" ? "Vinculado por ID de documento Relbase con Laminatiword." : detail.source_detection === "COMMENT_MARKER" ? "Detectado como Laminatiword por marcador histórico en el comentario." : "Documento creado directamente en Relbase, sin vínculo local."}
                      </p>
                      {detail.comment && <div className="mt-3 border-t border-neutral-100 pt-3"><p className="text-xs font-semibold text-neutral-600">Observación</p><p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-neutral-900">{detail.comment}</p></div>}
                    </DetailSection>
                  </div>
                ) : <div className="p-8 text-center text-sm text-neutral-600">No se encontró información para este documento.</div>}
              </div>
              <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-white px-4 py-3 sm:px-6">
                <div className="min-w-0 flex-1"><p className="text-xs font-semibold text-neutral-700">Acciones del documento</p><p role="status" className="mt-1 text-xs text-neutral-600">{copyFeedback || "Consulta de información tributaria"}</p></div>
                <div className="flex shrink-0 items-center gap-2">
                  {!detailLoading && !detailError && detail && (detail.track_id || detail.relbase_document_id || detail.order_number) && <button type="button" onClick={copyDocumentIds} title="Copiar identificadores" aria-label="Copiar identificadores" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-900 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-neutral-500"><Icon name="copy" className="h-5 w-5" /></button>}
                  {!detailLoading && !detailError && detail?.order_id && <Link href={`/admin/pedidos/${encodeURIComponent(detail.order_id)}`} title="Ver pedido relacionado" aria-label="Ver pedido relacionado" className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-black !text-white transition hover:bg-neutral-800 focus-visible:ring-2 focus-visible:ring-neutral-500"><Icon name="external" className="h-5 w-5" /></Link>}
                </div>
              </footer>
            </section>
          </dialog>
        </div>
      </div>
    </main>
  );
}

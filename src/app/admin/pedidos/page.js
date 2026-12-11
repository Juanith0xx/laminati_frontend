"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAdminOrders } from "@/services/orderManagement.service";

const EMPTY = {
  search: "", source: "ALL", status: "ALL", payment_status: "ALL",
  fulfillment_status: "ALL", from: "", to: "", page: 1, limit: 20,
};
const OPTIONS = {
  source: [{ value: "ALL", label: "Todos los canales" }, { value: "WEB", label: "Online" }, { value: "STORE", label: "Showroom" }],
  status: ["ALL", "PENDING", "CONFIRMED", "PROCESSING", "COMPLETED", "CANCELLED"].map((v) => ({ value: v, label: ({ ALL: "Todos los estados", PENDING: "Pendiente", CONFIRMED: "Confirmado", PROCESSING: "En proceso", COMPLETED: "Completado", CANCELLED: "Cancelado" })[v] })),
  payment_status: ["ALL", "PENDING", "AWAITING_CONFIRMATION", "AUTHORIZED", "PAID", "FAILED", "REFUNDED", "CANCELLED"].map((v) => ({ value: v, label: ({ ALL: "Todos los pagos", PENDING: "Pendiente", AWAITING_CONFIRMATION: "Esperando confirmación", AUTHORIZED: "Autorizado", PAID: "Pagado", FAILED: "Fallido", REFUNDED: "Reembolsado", CANCELLED: "Cancelado" })[v] })),
  fulfillment_status: ["ALL", "PENDING", "PREPARING", "READY_FOR_PICKUP", "DELIVERED", "CANCELLED"].map((v) => ({ value: v, label: ({ ALL: "Todos los retiros", PENDING: "Pendiente", PREPARING: "Preparando", READY_FOR_PICKUP: "Listo para retiro", DELIVERED: "Entregado", CANCELLED: "Cancelado" })[v] })),
};
const money = (amount) => new Intl.NumberFormat("es-CL", {
  style: "currency", currency: "CLP", maximumFractionDigits: 0,
}).format(Number(amount) || 0);
const dateTime = (value) => value
  ? new Intl.DateTimeFormat("es-CL", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Santiago" }).format(new Date(value))
  : "—";
const human = (value) => ({
  PENDING: "Pendiente", CONFIRMED: "Confirmado", PROCESSING: "En proceso",
  COMPLETED: "Completado", CANCELLED: "Cancelado", PAID: "Pagado",
  AWAITING_CONFIRMATION: "Por confirmar", AUTHORIZED: "Autorizado",
  FAILED: "Fallido", REFUNDED: "Reembolsado", PREPARING: "Preparando",
  READY_FOR_PICKUP: "Listo para retiro", DELIVERED: "Entregado",
})[value] || value || "—";
function Pill({ value, type = "status" }) {
  if (type === "channel") {
    const channel = value === "WEB"
      ? { label: "Online", icon: "globe" }
      : value === "STORE"
        ? { label: "Showroom", icon: "store" }
        : { label: value || "Sin canal", icon: "unknown" };
    return (
      <span
        role="img"
        aria-label={channel.label}
        title={channel.label}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-violet-200 bg-violet-50 text-violet-700"
      >
        <Icon name={channel.icon} className="h-5 w-5" />
      </span>
    );
  }
  const good = value === "PAID" || value === "COMPLETED" || value === "DELIVERED";
  const bad = value === "CANCELLED" || value === "FAILED" || value === "REFUNDED";
  const color = good ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : bad ? "border-rose-200 bg-rose-50 text-rose-700"
      : type === "channel" ? "border-violet-200 bg-violet-50 text-violet-700"
        : "border-amber-200 bg-amber-50 text-amber-700";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold ${color}`}>{type === "channel" ? value === "WEB" ? "Online" : "Showroom" : human(value)}</span>;
}
function Field({ label, children }) {
  return <label className="block min-w-0"><span className="mb-1.5 block text-xs font-semibold text-neutral-600">{label}</span>{children}</label>;
}
const controlClass = "h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-900 outline-none transition focus:border-neutral-900";

function Icon({ name, className = "h-5 w-5" }) {
  const paths = {
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
    refresh: <><path d="M20 11a8 8 0 1 0-2 6"/><path d="M20 4v7h-7"/></>,
    dashboard: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    bag: <><path d="M5 7h14l2 14H3L5 7Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
    wallet: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M21 10h-6a2 2 0 0 0 0 4h6"/></>,
    package: <><path d="m12 3 9 5v8l-9 5-9-5V8l9-5Z M3 8l9 5 9-5 M12 13v8 M7.5 5.5l9 5"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    filter: <><path d="M4 6h16M7 12h10M10 18h4"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
    store: <><path d="M3 10l2-6h14l2 6v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0v-2ZM5 15v5h14v-5M10 20v-4h4v4"/><path d="M3 10h18"/></>,
    unknown: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17h.01"/></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>{paths[name]}</svg>;
}

function SummaryCard({ label, value, detail, icon }) {
  return (
    <article className="min-w-0 rounded-[22px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-neutral-500">{label}</p>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-50 text-neutral-600"><Icon name={icon} /></span>
      </div>
      <p className="mt-3 break-words text-2xl font-semibold tracking-tight tabular-nums text-black">{value}</p>
      <p className="mt-1 text-xs text-neutral-500">{detail}</p>
    </article>
  );
}

function OrderCard({ order }) {
  const skus = Array.isArray(order.product_skus) ? order.product_skus : [];
  const labelClass = "mb-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-neutral-500";
  return (
    <article className="rounded-[24px] border border-black/10 bg-white p-5 transition-colors hover:border-black/20 sm:p-6">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-[1.65fr_.8fr_1fr_1fr]">
        <div className="min-w-0">
          <p className="break-words text-sm font-semibold text-black">{order.order_number}</p>
          <p className="mt-1 text-xs text-neutral-500">{dateTime(order.created_at)}</p>
          <div className="mt-3">
            <p className="break-words text-sm font-medium text-neutral-900">{order.customer_name || "—"}</p>
            <p className="mt-1 text-xs text-neutral-500">{order.customer_rut || "Sin RUT"}</p>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">{skus.map((sku, index) => <span key={`${sku}-${index}`} className="rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-semibold">{sku}</span>)}</div>
        </div>
        <div className="min-w-0"><p className={labelClass}>Canal</p><Pill value={order.source} type="channel" /></div>
        <div className="min-w-0"><p className={labelClass}>Total pedido</p><p className="break-words text-xl font-semibold tracking-tight tabular-nums">{money(order.total)}</p></div>
        <div className="min-w-0 space-y-3"><div><p className={labelClass}>Estado del pago</p><Pill value={order.payment_status} /></div><div><p className={labelClass}>Preparación</p><Pill value={order.fulfillment_status} /></div><div><p className={labelClass}>Estado del pedido</p><Pill value={order.status} /></div></div>
      </div>
      <div className="mt-5 flex justify-end border-t border-neutral-100 pt-4">
        <Link href={`/admin/pedidos/${order.id}`} title="Ver detalle" aria-label={`Ver detalle del pedido ${order.order_number}`} className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-black !text-white transition hover:bg-neutral-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/30 focus-visible:ring-offset-2"><Icon name="eye" /></Link>
      </div>
    </article>
  );
}

export default function AdminPedidosPage() {
  const [form, setForm] = useState(EMPTY);
  const [applied, setApplied] = useState(EMPTY);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    getAdminOrders({ ...applied, signal: controller.signal })
      .then((data) => { if (active) setResult(data); })
      .catch((err) => {
        if (active && err?.name !== "AbortError") {
          setError(err?.message || "No fue posible consultar los pedidos");
          setResult(null);
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; controller.abort(); };
  }, [applied, reload]);

  const setField = (name, value) => setForm((current) => ({ ...current, [name]: value }));
  const submit = (event) => {
    event.preventDefault();
    if (form.from && form.to && form.from > form.to) {
      setError("La fecha inicial no puede ser posterior a la fecha final.");
      return;
    }
    setApplied({ ...form, page: 1 });
  };
  const reset = () => { setForm({ ...EMPTY }); setApplied({ ...EMPTY }); setError(""); };
  const pagination = result?.pagination;
  const orders = Array.isArray(result?.orders) ? result.orders : [];

  const metricsReady = !loading && !error && result !== null;
  const paidTotal = orders.filter((order) => order.payment_status === "PAID").reduce((sum, order) => sum + (Number(order.total) || 0), 0);
  const preparing = orders.filter((order) => order.fulfillment_status === "PREPARING").length;
  const delivered = orders.filter((order) => order.fulfillment_status === "DELIVERED").length;
  const totalOrders = pagination?.total;
  const metric = (value) => metricsReady ? value : "—";

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-5 px-4 py-6 text-neutral-950 sm:px-6 lg:px-8">
      <div className="space-y-5">
        <header className="overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,.05)]">
          <div className="h-[3px] bg-gradient-to-r from-red-400 via-pink-400 to-violet-600" />
          <div className="flex flex-col gap-5 px-6 py-6 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">Laminati · Backoffice</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">Gestión de pedidos</h1>
              <p className="mt-1 text-sm text-neutral-500">Pedidos online y del Showroom · búsqueda por número, cliente o SKU.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href="/admin/dashboard" title="Dashboard" aria-label="Dashboard" className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-black/10 text-neutral-700 transition hover:bg-neutral-50 focus-visible:ring-2 focus-visible:ring-black/30"><Icon name="dashboard" /></Link>
              <button type="button" onClick={() => setReload((n) => n + 1)} disabled={loading} title="Actualizar pedidos" aria-label="Actualizar pedidos" className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-black text-white transition hover:bg-neutral-800 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-black/30"><Icon name="refresh" /></button>
            </div>
          </div>
        </header>

        <section aria-label="Resumen de pedidos" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard label="Total pedidos" value={metric(totalOrders ?? "—")} detail="Total según filtros aplicados" icon="bag" />
          <SummaryCard label="Ventas pagadas" value={metric(money(paidTotal))} detail="Pedidos pagados de esta página" icon="wallet" />
          <SummaryCard label="En preparación" value={metric(preparing)} detail="Pedidos de esta página" icon="package" />
          <SummaryCard label="Entregados" value={metric(delivered)} detail="Pedidos de esta página" icon="check" />
        </section>

        <form onSubmit={submit} className="rounded-[26px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)] sm:p-6">
          <div className="mb-4 flex items-center justify-between"><h2 className="text-base font-semibold">Buscar y filtrar</h2><Icon name="filter" className="h-5 w-5 text-neutral-500" /></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="sm:col-span-2"><Field label="Número, cliente, RUT o código de laminado"><div className="relative"><span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-neutral-400"><Icon name="search" className="h-4 w-4" /></span><input value={form.search} onChange={(e) => setField("search", e.target.value)} maxLength={120} placeholder="Ej. LMT-..., 668R, Apple Tree..." className={`${controlClass} pl-10`} /></div></Field></div>
            <Field label="Canal"><select value={form.source} onChange={(e) => setField("source", e.target.value)} className={controlClass}>{OPTIONS.source.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></Field>
            <Field label="Estado del pedido"><select value={form.status} onChange={(e) => setField("status", e.target.value)} className={controlClass}>{OPTIONS.status.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></Field>
            <Field label="Estado del pago"><select value={form.payment_status} onChange={(e) => setField("payment_status", e.target.value)} className={controlClass}>{OPTIONS.payment_status.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></Field>
            <Field label="Retiro / preparación"><select value={form.fulfillment_status} onChange={(e) => setField("fulfillment_status", e.target.value)} className={controlClass}>{OPTIONS.fulfillment_status.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}</select></Field>
            <Field label="Desde"><input type="date" value={form.from} onChange={(e) => setField("from", e.target.value)} className={controlClass} /></Field>
            <Field label="Hasta"><input type="date" value={form.to} onChange={(e) => setField("to", e.target.value)} className={controlClass} /></Field>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="submit" className="h-11 rounded-xl bg-black px-7 text-sm font-semibold text-white hover:bg-neutral-800">Aplicar filtros</button>
            <button type="button" onClick={reset} className="h-11 rounded-xl border border-neutral-200 px-5 text-sm font-medium hover:bg-neutral-50">Limpiar filtros</button>
            <span className="text-xs text-neutral-400">Fechas según creación del pedido · horario de Chile.</span>
          </div>
        </form>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 py-2">
            <h2 className="text-lg font-semibold">Pedidos registrados</h2>
            <span className="rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-600">{loading ? "Consultando..." : `${pagination?.total ?? 0} resultados`}</span>
          </div>
          {error && <div role="alert" className="m-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error} <button type="button" onClick={() => setReload((n) => n + 1)} className="ml-2 font-semibold underline">Reintentar</button></div>}
          {loading && <p role="status" className="p-10 text-center text-sm text-neutral-500">Cargando pedidos...</p>}
          {!loading && !error && orders.length === 0 && <p className="p-10 text-center text-sm text-neutral-500">No se encontraron pedidos con estos filtros.</p>}
          {!loading && !error && orders.length > 0 && <>
            <div className="space-y-3">{orders.map((order) => <OrderCard key={order.id} order={order} />)}</div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-black/5 bg-white px-5 py-4 sm:px-7">
              <span className="text-xs text-neutral-500">Página {pagination?.page ?? 1} de {pagination?.total_pages ?? 1}</span>
              <div className="flex gap-2"><button type="button" disabled={!pagination?.has_previous_page} onClick={() => setApplied((current) => ({ ...current, page: current.page - 1 }))} className="h-10 rounded-xl border border-neutral-200 px-4 text-sm disabled:opacity-40">Anterior</button><button type="button" disabled={!pagination?.has_next_page} onClick={() => setApplied((current) => ({ ...current, page: current.page + 1 }))} className="h-10 rounded-xl border border-neutral-200 px-4 text-sm disabled:opacity-40">Siguiente</button></div>
            </div>
          </>}
        </section>
      </div>
    </main>
  );
}

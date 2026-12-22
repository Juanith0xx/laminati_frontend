"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  listAdminAuthHistory,
  listAdminOnlineUsers,
} from "@/services/adminUsers.service";
import { connectRealtimeSocket } from "@/services/realtimeSocket.service";

const EMPTY_SUMMARY = {
  total_events: 0,
  login_success: 0,
  login_failed: 0,
  logout: 0,
  distinct_users: 0,
  last_event_at: null,
  last_login_success_at: null,
  last_login_failed_at: null,
};

const EMPTY_PAGINATION = {
  page: 1,
  limit: 25,
  total: 0,
  total_pages: 1,
};

const EVENT_LABELS = {
  LOGIN_SUCCESS: "Inicio de sesión",
  LOGIN_FAILED: "Intento fallido",
  LOGOUT: "Cierre de sesión",
};

const FAILURE_LABELS = {
  INVALID_LOGIN_PAYLOAD: "Datos de acceso inválidos",
  USER_NOT_FOUND: "Usuario no encontrado",
  INVALID_PASSWORD: "Contraseña incorrecta",
  ACCOUNT_DISABLED: "Cuenta deshabilitada",
  LOGIN_PROCESS_ERROR: "Error durante el inicio de sesión",
  RATE_LIMITED: "Demasiados intentos de acceso",
};

const ROLE_LABELS = {
  ADMIN: "Administrador",
  VENDEDOR: "Vendedor",
  GERENCIA_ITALIA: "Gerencia Italia",
  CLIENTE: "Cliente",
  USUARIO_EMPRESA: "Usuario empresa",
};

const sessionDate = new Intl.DateTimeFormat("es-CL", {
  dateStyle: "medium",
  timeZone: "America/Santiago",
});

const sessionTime = new Intl.DateTimeFormat("es-CL", {
  timeStyle: "short",
  hourCycle: "h23",
  timeZone: "America/Santiago",
});

function SessionTimestamp({ value, stacked = false }) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return "—";

  return (
    <time dateTime={date.toISOString()} className="tabular-nums">
      {sessionDate.format(date)}
      {stacked ? <br /> : " · "}
      <span className="whitespace-nowrap">{sessionTime.format(date)} Hrs</span>
    </time>
  );
}

function formatEvent(eventType) {
  return EVENT_LABELS[eventType] || eventType || "Evento";
}

function formatFailure(reason) {
  return FAILURE_LABELS[reason] || reason || "—";
}

function formatRole(role) {
  return ROLE_LABELS[role] || role || "Sin perfil";
}

function getEventStyle(eventType) {
  if (eventType === "LOGIN_SUCCESS") {
    return {
      badge: "bg-emerald-50 text-emerald-700 ring-emerald-200",
      dot: "bg-emerald-500",
    };
  }

  if (eventType === "LOGIN_FAILED") {
    return {
      badge: "bg-red-50 text-red-700 ring-red-200",
      dot: "bg-red-500",
    };
  }

  return {
    badge: "bg-neutral-100 text-neutral-700 ring-neutral-200",
    dot: "bg-neutral-400",
  };
}

const EVENT_FILTERS = [
  { type: "ALL", label: "Eventos", key: "total_events", color: "border-neutral-200 bg-white text-neutral-800" },
  { type: "LOGIN_SUCCESS", label: "Accesos exitosos", key: "login_success", last: "last_login_success_at", color: "border-emerald-200 bg-emerald-50 text-emerald-900" },
  { type: "LOGIN_FAILED", label: "Intentos fallidos", key: "login_failed", last: "last_login_failed_at", color: "border-red-200 bg-red-50 text-red-900" },
  { type: "LOGOUT", label: "Cierres de sesión", key: "logout", color: "border-slate-200 bg-slate-50 text-slate-900" },
];

const DEVICE_LABELS = { DESKTOP: "Escritorio", MOBILE: "Móvil", TABLET: "Tablet" };

function OnlineUsers() {
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(false);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const socket = connectRealtimeSocket();
    let refreshTimer;
    let request;

    const refresh = async () => {
      request?.abort();
      const controller = new AbortController();
      request = controller;

      try {
        const response = await listAdminOnlineUsers({ signal: controller.signal });
        if (controller.signal.aborted) return;
        setUsers(Array.isArray(response?.data) ? response.data : []);
        setError(false);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    };

    const scheduleRefresh = () => {
      // Multiple sessions may connect or disconnect together.
      if (refreshTimer) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = null;
        refresh();
      }, 150);
    };

    const handleConnect = () => {
      setLive(true);
      scheduleRefresh();
    };
    const handleDisconnect = () => setLive(false);

    socket?.on("connect", handleConnect);
    socket?.on("disconnect", handleDisconnect);
    socket?.on("presence:update", scheduleRefresh);
    if (socket?.connected) handleConnect();
    else scheduleRefresh();

    const poll = window.setInterval(scheduleRefresh, 30000);
    return () => {
      window.clearInterval(poll);
      window.clearTimeout(refreshTimer);
      request?.abort();
      socket?.off("connect", handleConnect);
      socket?.off("disconnect", handleDisconnect);
      socket?.off("presence:update", scheduleRefresh);
    };
  }, []);

  return (
    <section aria-labelledby="online-users-title" className="rounded-[26px] border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="online-users-title" className="text-lg font-semibold text-neutral-950">Usuarios en línea</h2>
        {users !== null && !error && (
          <span role="status" className={`rounded-full px-3 py-1 text-xs font-semibold ${live ? "bg-emerald-50 text-emerald-800" : "bg-neutral-100 text-neutral-700"}`}>
            {users.length} en línea · {live ? "En vivo" : "Actualización periódica"}
          </span>
        )}
      </div>

      {error ? (
        <p role="status" className="mt-3 text-sm text-neutral-600">No se pudo actualizar la presencia. Se reintentará automáticamente.</p>
      ) : users === null ? (
        <p role="status" className="mt-3 text-sm text-neutral-600">Consultando usuarios conectados…</p>
      ) : users.length === 0 ? (
        <p className="mt-3 text-sm text-neutral-600">No hay usuarios conectados en este momento.</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {users.map((user) => {
            const name = [user.first_name, user.last_name].filter(Boolean).join(" ");
            return (
              <li key={user.id} className="min-w-0 rounded-xl border border-emerald-100 bg-emerald-50/50 px-4 py-3">
                <p className="flex items-center gap-2 break-words text-sm font-semibold text-neutral-950">
                  <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-emerald-500" />
                  <span className="min-w-0">{name || user.email}</span>
                </p>
                {name && user.email && <p className="mt-0.5 break-all text-xs text-neutral-600">{user.email}</p>}
                <p className="mt-1 text-xs text-neutral-700">
                  {formatRole(user.role)} · {user.active_sessions} {user.active_sessions === 1 ? "sesión" : "sesiones"}
                  {user.device_type && ` · ${DEVICE_LABELS[user.device_type] || user.device_type}`}
                </p>
                {user.connected_at && <p className="mt-1 text-xs text-neutral-600">Desde <SessionTimestamp value={user.connected_at} /></p>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function AdminSessionHistoryPage() {
  const [events, setEvents] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [filters, setFilters] = useState({
    search: "",
    event_type: "ALL",
    success: "ALL",
    device_type: "ALL",
    date_from: "",
    date_to: "",
  });

  const loadHistory = useCallback(
    async (page = 1, signal) => {
      try {
        setLoading(true);
        setError("");

        const response = await listAdminAuthHistory(
          {
            search: filters.search,
            event_type:
              filters.event_type === "ALL"
                ? ""
                : filters.event_type,
            success:
              filters.success === "ALL"
                ? ""
                : filters.success,
            device_type:
              filters.device_type === "ALL"
                ? ""
                : filters.device_type,
            date_from: filters.date_from,
            date_to: filters.date_to,
            page,
            limit: 25,
          },
          { signal }
        );

        setEvents(Array.isArray(response?.data) ? response.data : []);
        setSummary(response?.summary || EMPTY_SUMMARY);
        setPagination(response?.pagination || {
          ...EMPTY_PAGINATION,
          page,
        });
      } catch (requestError) {
        if (requestError?.name === "AbortError") return;

        setError(
          requestError?.message ||
            "No fue posible cargar el historial de sesiones."
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [filters]
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => loadHistory(1, controller.signal), 0);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [loadHistory]);

  const hasFilters = useMemo(
    () =>
      Boolean(
        filters.search ||
          filters.event_type !== "ALL" ||
          filters.success !== "ALL" ||
          filters.device_type !== "ALL" ||
          filters.date_from ||
          filters.date_to
      ),
    [filters]
  );

  const applySearch = (event) => {
    event.preventDefault();
    setFilters((previous) => ({
      ...previous,
      search: searchInput.trim(),
    }));
  };

  const clearFilters = () => {
    setSearchInput("");
    setFilters({
      search: "",
      event_type: "ALL",
      success: "ALL",
      device_type: "ALL",
      date_from: "",
      date_to: "",
    });
  };

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-5 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-6">
      <section className="overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,.05)]">
        <div className="h-[3px] bg-gradient-to-r from-red-400 via-pink-400 to-violet-600" />
        <div className="flex flex-col gap-5 px-6 py-6 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              Laminati · Backoffice
            </p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">
              Historial de sesiones
            </h1>
            <p className="mt-1 max-w-3xl text-sm text-neutral-500">
              Auditoría de inicios de sesión, intentos fallidos y cierres de sesión registrados en Laminatiword.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadHistory(pagination.page || 1)}
            disabled={loading}
            className="h-11 rounded-full border border-black/10 bg-white px-5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
          >
            {loading ? "Actualizando..." : "Actualizar"}
          </button>
        </div>
      </section>

        <section aria-label="Filtros rápidos por evento" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          {EVENT_FILTERS.map(({ type, label, key, last, color }) => (
            <button
              key={type}
              type="button"
              aria-pressed={filters.event_type === type}
              onClick={() => setFilters((previous) => ({ ...previous, event_type: type, success: "ALL" }))}
              className={`rounded-3xl border p-4 text-left shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-5 ${color} ${filters.event_type === type ? "ring-1 ring-current" : ""}`}
            >
              <span className="block text-[10px] font-semibold uppercase tracking-[0.12em]">{label}</span>
              <span className="mt-1 block text-3xl font-semibold tabular-nums">{summary[key] || 0}</span>
              {type === "ALL" && <span className="mt-0.5 block text-xs">{summary.distinct_users || 0} usuarios distintos</span>}
              {last && summary[last] && (
                <span className="mt-0.5 block text-xs"><SessionTimestamp value={summary[last]} /></span>
              )}
            </button>
          ))}
        </section>

        <section className="rounded-[26px] border border-black/5 bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,.04)] sm:p-6">
          <form
            onSubmit={applySearch}
            className="grid grid-cols-1 items-end gap-4 sm:grid-cols-2 xl:grid-cols-3"
          >
            <div className="space-y-1.5 sm:col-span-2">
              <label htmlFor="session-search" className="text-xs font-semibold text-neutral-700">
                Usuario, correo o IP
              </label>
              <div className="flex gap-2">
                <input
                  id="session-search"
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Buscar..."
                  className="h-11 min-w-0 flex-1 rounded-xl border border-neutral-200 bg-white px-3.5 text-sm outline-none transition focus:border-black"
                />
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-black px-5 text-sm font-semibold !text-white transition hover:bg-neutral-800 hover:!text-white"
                >
                  Buscar
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={clearFilters}
              disabled={!hasFilters && !searchInput}
              className="h-11 justify-self-start xl:justify-self-end rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-40"
            >
              Limpiar
            </button>

            <label className="min-w-0 space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Evento
              </span>
              <select
                value={filters.event_type}
                onChange={(event) =>
                  setFilters((previous) => ({
                    ...previous,
                    event_type: event.target.value,
                  }))
                }
                className="h-11 w-full min-w-0 rounded-xl border border-neutral-200 bg-white px-3.5 text-sm outline-none transition focus:border-black"
              >
                <option value="ALL">Todos</option>
                <option value="LOGIN_SUCCESS">Inicio exitoso</option>
                <option value="LOGIN_FAILED">Intento fallido</option>
                <option value="LOGOUT">Cierre de sesión</option>
              </select>
            </label>

            <label className="min-w-0 space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Resultado
              </span>
              <select
                value={filters.success}
                onChange={(event) =>
                  setFilters((previous) => ({
                    ...previous,
                    success: event.target.value,
                  }))
                }
                className="h-11 w-full min-w-0 rounded-xl border border-neutral-200 bg-white px-3.5 text-sm outline-none transition focus:border-black"
              >
                <option value="ALL">Todos</option>
                <option value="true">Exitoso</option>
                <option value="false">Fallido</option>
              </select>
            </label>

            <label className="min-w-0 space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Dispositivo
              </span>
              <select
                value={filters.device_type}
                onChange={(event) =>
                  setFilters((previous) => ({
                    ...previous,
                    device_type: event.target.value,
                  }))
                }
                className="h-11 w-full min-w-0 rounded-xl border border-neutral-200 bg-white px-3.5 text-sm outline-none transition focus:border-black"
              >
                <option value="ALL">Todos</option>
                <option value="DESKTOP">Desktop</option>
                <option value="MOBILE">Móvil</option>
                <option value="TABLET">Tablet</option>
              </select>
            </label>

            <label className="min-w-0 space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Desde
              </span>
              <input
                type="date"
                value={filters.date_from}
                onChange={(event) =>
                  setFilters((previous) => ({
                    ...previous,
                    date_from: event.target.value,
                  }))
                }
                className="h-11 w-full min-w-0 rounded-xl border border-neutral-200 bg-white px-3.5 text-sm outline-none transition focus:border-black"
              />
            </label>

            <label className="min-w-0 space-y-1.5">
              <span className="text-xs font-semibold text-neutral-700">
                Hasta
              </span>
              <input
                type="date"
                value={filters.date_to}
                onChange={(event) =>
                  setFilters((previous) => ({
                    ...previous,
                    date_to: event.target.value,
                  }))
                }
                className="h-11 w-full min-w-0 rounded-xl border border-neutral-200 bg-white px-3.5 text-sm outline-none transition focus:border-black"
              />
            </label>

          </form>
        </section>

        <OnlineUsers />

        {error ? (
          <div className="rounded-[20px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        ) : null}

        <section className="overflow-hidden rounded-[26px] border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="flex flex-col gap-2 border-b border-neutral-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h2 className="text-lg font-semibold text-black">
                Eventos registrados
              </h2>
              <p className="mt-0.5 text-xs text-neutral-500">
                {Number(pagination.total || 0)} registro{Number(pagination.total || 0) === 1 ? "" : "s"}
              </p>
            </div>
            <div className="text-xs text-neutral-600 sm:text-right">
              {summary.last_event_at && <p>Último evento · <SessionTimestamp value={summary.last_event_at} /></p>}
              <p className="mt-0.5">Hora de Santiago</p>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-64 items-center justify-center px-5 py-10 text-sm text-neutral-500">
              Cargando historial de sesiones...
            </div>
          ) : events.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-5 py-10 text-center">
              <p className="text-sm font-semibold text-neutral-700">
                Sin eventos para mostrar
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                No existen registros que coincidan con los filtros seleccionados.
              </p>
            </div>
          ) : (
            <div className="grid items-start gap-4 bg-neutral-50 p-4 xl:grid-cols-2 sm:p-6">
              {events.map((event) => {
                const style = getEventStyle(event.event_type);
                const fullName = [event.first_name, event.last_name].filter(Boolean).join(" ");

                return (
                  <article key={event.id} className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="break-words text-sm font-semibold text-neutral-950">{fullName || "Usuario no disponible"}</h3>
                        {event.email && <p className="mt-0.5 break-all text-xs text-neutral-600">{event.email}</p>}
                        {event.role && <p className="mt-1 text-xs text-neutral-600">{formatRole(event.role)}</p>}
                      </div>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${style.badge}`}>
                        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${style.dot}`} />
                        {formatEvent(event.event_type)}
                      </span>
                    </div>

                    <dl className="mt-4 grid grid-cols-2 gap-4 rounded-xl bg-neutral-50 p-3 text-xs text-neutral-700 sm:grid-cols-3">
                      <div>
                        <dt className="mb-1 font-semibold text-neutral-900">Fecha</dt>
                        <dd><SessionTimestamp value={event.created_at} stacked /></dd>
                      </div>
                      <div className="min-w-0 break-words">
                        <dt className="mb-1 font-semibold text-neutral-900">Dispositivo</dt>
                        <dd>{DEVICE_LABELS[event.device_type] || event.device_type || "—"}</dd>
                        {(event.browser || event.operating_system) && (
                          <dd className="mt-0.5">{[event.browser, event.operating_system].filter(Boolean).join(" · ")}</dd>
                        )}
                      </div>
                      <div>
                        <dt className="mb-1 font-semibold text-neutral-900">Dirección IP</dt>
                        <dd className="break-all font-mono">{event.ip_address || "—"}</dd>
                      </div>
                    </dl>

                    {event.failure_reason && (
                      <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                        {formatFailure(event.failure_reason)}
                      </p>
                    )}

                    {event.user_agent && (
                      <details className="mt-3 text-xs text-neutral-700">
                        <summary className="cursor-pointer font-medium hover:underline">Detalle técnico</summary>
                        <p className="mt-2 break-all rounded-xl bg-neutral-50 p-3 font-mono">{event.user_agent}</p>
                      </details>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-3 border-t border-neutral-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10px] text-neutral-400">
              Página {Number(pagination.page || 1)} de {Math.max(1, Number(pagination.total_pages || 1))}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => loadHistory(Math.max(1, Number(pagination.page || 1) - 1))}
                disabled={loading || Number(pagination.page || 1) <= 1}
                className="h-10 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-40"
              >
                Anterior
              </button>
              <button
                type="button"
                onClick={() => loadHistory(Number(pagination.page || 1) + 1)}
                disabled={loading || Number(pagination.page || 1) >= Number(pagination.total_pages || 1)}
                className="h-10 rounded-xl border border-neutral-200 bg-white px-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-50 disabled:opacity-40"
              >
                Siguiente
              </button>
            </div>
          </div>
        </section>
    </main>
  );
}

"use client";

import { useEffect, useId, useRef, useState } from "react";

const ACCESS_TOKEN = (process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || "").trim();
const CONFIGURED = ACCESS_TOKEN.startsWith("pk.");
const ENDPOINT = "https://api.mapbox.com/search/geocode/v6/forward";

const featureId = (feature) => feature?.properties?.mapbox_id || feature?.id || "";
const featureLabel = (feature) => feature?.properties?.full_address ||
  [feature?.properties?.name, feature?.properties?.place_formatted].filter(Boolean).join(", ");

// Chile: locality commonly identifies the comuna in metropolitan areas.
// A district can be a province, so it must not be used as a comuna fallback.
export function mapChileanAddress(feature) {
  const properties = feature?.properties || {};
  const context = properties.context || {};
  if (String(context.country?.country_code || "").toUpperCase() !== "CL") {
    throw new Error("Selecciona una dirección de Chile.");
  }
  if (properties.feature_type !== "address" || !properties.name) {
    throw new Error("Selecciona una dirección con numeración.");
  }
  return {
    address: properties.name,
    commune: context.locality?.name || context.place?.name || "",
    city: context.place?.name || "",
    region: context.region?.name || "",
    country: "Chile",
  };
}

async function searchMapbox(query, { permanent = false, signal } = {}) {
  const params = new URLSearchParams({
    q: query,
    access_token: ACCESS_TOKEN,
    country: "cl",
    language: "es",
    types: "address",
    limit: permanent ? "1" : "5",
    autocomplete: permanent ? "false" : "true",
    permanent: String(permanent),
  });
  const response = await fetch(`${ENDPOINT}?${params}`, { signal, cache: "no-store" });
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error(permanent
        ? "Mapbox rechazó la consulta permanente. Revisa permisos, facturación y restricciones del token."
        : "Mapbox rechazó la búsqueda. Revisa el token y las restricciones de dominio.");
    }
    if (response.status === 429) throw new Error("Límite de consultas de Mapbox alcanzado. Intenta nuevamente.");
    throw new Error(`Mapbox no disponible (HTTP ${response.status}).`);
  }
  const data = await response.json();
  return Array.isArray(data.features) ? data.features : [];
}

function staticMapUrl(feature) {
  const coordinates = feature?.geometry?.coordinates || [];
  const [longitude, latitude] = coordinates;
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) ||
      Math.abs(longitude) > 180 || Math.abs(latitude) > 85) return "";
  const point = `${longitude.toFixed(6)},${latitude.toFixed(6)}`;
  return `https://api.mapbox.com/styles/v1/mapbox/streets-v12/static/pin-s+6953af(${point})/${point},15,0/480x128?access_token=${encodeURIComponent(ACCESS_TOKEN)}`;
}

export default function AddressAutocomplete({ value, onChange, onSelect, className = "" }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [revision, setRevision] = useState(0);
  const [suggestions, setSuggestions] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState(null);
  const [mapError, setMapError] = useState(false);
  const searchController = useRef(null);
  const selectionController = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => () => {
    searchController.current?.abort();
    selectionController.current?.abort();
  }, []);

  useEffect(() => {
    if (!CONFIGURED || !open || query.trim().length < 4) return;
    const controller = new AbortController();
    searchController.current = controller;
    const timer = window.setTimeout(async () => {
      if (controller.signal.aborted) return;
      setBusy(true);
      try {
        const text = query.trim().replace(/;/g, " ").slice(0, 256);
        const items = (await searchMapbox(text, { signal: controller.signal }))
          .filter((feature) => featureId(feature) && featureLabel(feature));
        if (controller.signal.aborted) return;
        setSuggestions(items);
        setActive(-1);
        setMessage(items.length ? "" : "Sin coincidencias. Agrega la comuna a la búsqueda o completa la ubicación manualmente.");
      } catch (error) {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setMessage(`${error.message || "Autocompletado no disponible."} Puedes completar la ubicación manualmente.`);
        }
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    }, 350);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, open, revision]);

  function startSearch(text) {
    searchController.current?.abort();
    selectionController.current?.abort();
    setQuery(text);
    setRevision((current) => current + 1);
    setSuggestions([]);
    setActive(-1);
    setBusy(false);
    setMessage("");
    setPreview(null);
    setMapError(false);
    setOpen(true);
  }

  function dismiss() {
    searchController.current?.abort();
    setOpen(false);
    setSuggestions([]);
    setActive(-1);
    setBusy(false);
  }

  async function select(prediction) {
    searchController.current?.abort();
    selectionController.current?.abort();
    const controller = new AbortController();
    selectionController.current = controller;
    setOpen(false);
    setQuery("");
    setSuggestions([]);
    setActive(-1);
    setBusy(true);
    setMessage("");
    setPreview(null);
    setMapError(false);
    try {
      // Only the explicitly selected address is retrieved for permanent storage.
      const id = featureId(prediction);
      const features = await searchMapbox(id, { permanent: true, signal: controller.signal });
      if (controller.signal.aborted) return;
      const feature = features.find((item) => featureId(item) === id);
      if (!feature) throw new Error("No se pudo confirmar la dirección seleccionada.");
      const mapped = mapChileanAddress(feature);
      onSelect(mapped);
      setPreview({ address: mapped.address, url: staticMapUrl(feature) });
      setMessage(mapped.commune && mapped.city && mapped.region
        ? "Dirección seleccionada. Verifica la comuna, ciudad y región antes de guardar."
        : "Dirección seleccionada. Completa manualmente los datos de ubicación faltantes.");
    } catch (error) {
      if (!controller.signal.aborted) setMessage(`${error.message || "No se pudo obtener la ubicación."} Completa los campos manualmente.`);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const expanded = open && suggestions.length > 0;
  return (
    <div className="relative min-w-0">
      <label htmlFor={id} className="mb-2 block text-xs font-semibold text-neutral-700">Dirección</label>
      <div className="flex items-start gap-2">
        <input
          ref={inputRef}
          id={id}
          className={className}
          value={value || ""}
          placeholder="Ej. Av. Providencia 1200"
          autoComplete="off"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={expanded ? `${id}-list` : undefined}
          aria-activedescendant={expanded && active >= 0 ? `${id}-option-${active}` : undefined}
          onChange={(event) => {
            onChange(event.target.value);
            startSearch(event.target.value);
          }}
          onBlur={() => { if (open) dismiss(); }}
          onKeyDown={(event) => {
            if (event.key === "Escape") { dismiss(); return; }
            if (!expanded) return;
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => event.key === "ArrowDown"
                ? (index + 1) % suggestions.length
                : index <= 0 ? suggestions.length - 1 : index - 1);
            } else if (event.key === "Enter" && active >= 0) {
              event.preventDefault();
              select(suggestions[active]);
            }
          }}
        />
        {CONFIGURED && value?.trim().length >= 4 ? (
          <button
            type="button"
            title="Buscar ubicación de la dirección actual"
            aria-label="Buscar ubicación de la dirección actual"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100"
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => { inputRef.current?.focus(); startSearch(value); }}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16 16 4 4" strokeLinecap="round"/></svg>
          </button>
        ) : null}
      </div>
      {expanded ? (
        <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-neutral-200 bg-white shadow-lg">
          <ul id={`${id}-list`} role="listbox" className="max-h-64 overflow-y-auto p-1">
            {suggestions.map((prediction, index) => (
              <li key={featureId(prediction)} id={`${id}-option-${index}`} role="option" aria-selected={active === index}
                className={`cursor-pointer rounded-lg px-3 py-3 text-sm text-neutral-800 ${active === index ? "bg-neutral-100" : "hover:bg-neutral-50"}`}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => select(prediction)}>
                {featureLabel(prediction)}
              </li>
            ))}
          </ul>
          <div className="border-t border-neutral-100 px-3 py-2 text-right font-sans text-xs font-normal tracking-normal whitespace-nowrap text-[#5E5E5E]" translate="no">© Mapbox</div>
        </div>
      ) : null}
      <p className="mt-1 text-[11px] leading-4 text-neutral-500" role="status">
        {busy ? "Buscando dirección…" : message || (CONFIGURED
          ? "Selecciona una sugerencia para completar la ubicación o ingresa los datos manualmente."
          : "Mapbox no configurado. Puedes completar la ubicación manualmente.")}
      </p>
      {preview?.address === value && preview?.url && !mapError ? (
        <div className="mt-2 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50">
          {/* Mapbox Static Images includes its own logo and attribution. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview.url} alt="Mapa de referencia de la dirección seleccionada" className="h-32 w-full object-contain" onError={() => setMapError(true)} />
        </div>
      ) : null}
      {mapError && preview?.address === value ? (
        <p className="mt-1 text-[11px] text-neutral-500">No se pudo mostrar el mapa de referencia. Verifica la dirección manualmente.</p>
      ) : null}
    </div>
  );
}

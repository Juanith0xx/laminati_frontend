"use client";

import { useEffect, useId, useRef, useState } from "react";

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
let placesPromise;

// Load only when the operator actually searches an address.
function loadPlaces() {
  if (!API_KEY) return Promise.reject(new Error("Google Maps no configurado"));
  if (placesPromise) return placesPromise;

  placesPromise = (async () => {
    if (!window.google?.maps?.importLibrary) {
      await new Promise((resolve, reject) => {
        const callback = "__laminatiPlacesReady";
        const script = document.createElement("script");
        let timer;
        const finish = (error) => {
          window.clearTimeout(timer);
          delete window[callback];
          script.onerror = null;
          if (error) {
            script.remove();
            reject(error);
          } else {
            resolve();
          }
        };
        window[callback] = () => finish();
        script.onerror = () => finish(new Error("No se pudo cargar Google Maps"));
        const params = new URLSearchParams({
          key: API_KEY,
          v: "weekly",
          loading: "async",
          language: "es",
          region: "CL",
          callback,
        });
        script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
        script.async = true;
        const nonce = document.querySelector("script[nonce]")?.nonce;
        if (nonce) script.nonce = nonce;
        timer = window.setTimeout(() => finish(new Error("Tiempo de espera agotado")), 15000);
        document.head.appendChild(script);
      });
    }
    return window.google.maps.importLibrary("places");
  })().catch((error) => {
    placesPromise = undefined;
    throw error;
  });
  return placesPromise;
}

export function mapChileanAddress(components = [], fallback = "") {
  const find = (type) => components.find((item) => item.types?.includes(type));
  const get = (type) => find(type)?.longText || "";
  const country = find("country");
  if (country?.shortText?.toUpperCase() !== "CL") {
    throw new Error("Selecciona una dirección de Chile.");
  }
  const street = get("route");
  const number = get("street_number");
  const unit = get("subpremise");
  const address = street && number
    ? `${street} ${number}${unit ? `, ${unit}` : ""}`
    : fallback;

  return {
    address,
    // Level 2 is generally the province in Chile, not the commune.
    commune: get("administrative_area_level_3") || get("sublocality_level_1") || get("locality"),
    city: get("locality") || get("postal_town"),
    region: get("administrative_area_level_1"),
    country: "Chile",
  };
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
  const session = useRef(null);
  const request = useRef(0);
  const inputRef = useRef(null);

  useEffect(() => () => { request.current += 1; }, []);

  useEffect(() => {
    if (!API_KEY || !open || query.trim().length < 4) return;
    const generation = ++request.current;
    const timer = window.setTimeout(async () => {
      setBusy(true);
      try {
        const { AutocompleteSuggestion, AutocompleteSessionToken } = await loadPlaces();
        if (request.current !== generation) return;
        if (!session.current) session.current = new AutocompleteSessionToken();
        const result = await AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: query.trim(),
          includedRegionCodes: ["cl"],
          includedPrimaryTypes: ["street_address", "premise", "subpremise", "route"],
          language: "es",
          region: "cl",
          sessionToken: session.current,
        });
        if (request.current !== generation) return;
        const items = (result.suggestions || []).map((s) => s.placePrediction).filter(Boolean);
        setSuggestions(items);
        setActive(-1);
        setMessage(items.length ? "" : "Sin coincidencias. Puedes completar la ubicación manualmente.");
      } catch {
        if (request.current === generation) {
          setSuggestions([]);
          setMessage("Autocompletado no disponible. Completa la ubicación manualmente.");
        }
      } finally {
        if (request.current === generation) setBusy(false);
      }
    }, 350);
    return () => {
      window.clearTimeout(timer);
      if (request.current === generation) request.current += 1;
    };
  }, [query, open, revision]);

  function startSearch(text) {
    request.current += 1;
    setQuery(text);
    setRevision((current) => current + 1);
    setSuggestions([]);
    setActive(-1);
    setBusy(false);
    setMessage("");
    setOpen(true);
    if (!text.trim()) session.current = null;
  }

  function dismiss() {
    request.current += 1;
    setOpen(false);
    setSuggestions([]);
    setActive(-1);
    setBusy(false);
  }

  async function select(prediction) {
    const generation = ++request.current;
    setOpen(false);
    setQuery("");
    setSuggestions([]);
    setActive(-1);
    setBusy(true);
    setMessage("");
    session.current = null;
    try {
      const place = prediction.toPlace();
      await place.fetchFields({ fields: ["addressComponents", "formattedAddress"] });
      if (request.current !== generation) return;
      const mapped = mapChileanAddress(place.addressComponents, place.formattedAddress || prediction.text.toString());
      onSelect(mapped);
      setMessage("Dirección seleccionada. Verifica la comuna, ciudad y región antes de guardar.");
    } catch {
      if (request.current === generation) setMessage("No se pudo obtener la ubicación. Completa los campos manualmente.");
    } finally {
      if (request.current === generation) setBusy(false);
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
        {API_KEY && value?.trim().length >= 4 ? (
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
              <li key={prediction.placeId} id={`${id}-option-${index}`} role="option" aria-selected={active === index}
                className={`cursor-pointer rounded-lg px-3 py-3 text-sm text-neutral-800 ${active === index ? "bg-neutral-100" : "hover:bg-neutral-50"}`}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => select(prediction)}>
                {prediction.text.toString()}
              </li>
            ))}
          </ul>
          <div className="border-t border-neutral-100 px-3 py-2 text-right font-sans text-xs font-normal tracking-normal whitespace-nowrap text-[#5E5E5E]" translate="no">Google Maps</div>
        </div>
      ) : null}
      <p className="mt-1 text-[11px] leading-4 text-neutral-500" role="status">
        {busy ? "Buscando dirección…" : message || (API_KEY
          ? "Selecciona una sugerencia o completa la ubicación manualmente."
          : "Autocompletado no configurado. Puedes completar la ubicación manualmente.")}
      </p>
    </div>
  );
}

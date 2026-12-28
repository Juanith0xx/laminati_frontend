"use client";

import { useEffect, useSyncExternalStore } from "react";

const key = "laminati-theme";

function applyTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#101112" : "#ffffff");
}

function subscribe(update) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const isDark = () => document.documentElement.dataset.theme === "dark";

export default function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const label = dark ? "Activar modo claro" : "Activar modo oscuro";

  useEffect(() => {
    applyTheme(isDark());
    function sync(event) {
      if (event.key === key || event.key === null) applyTheme(event.newValue === "dark");
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function toggle() {
    applyTheme(!isDark());
    try {
      localStorage.setItem(key, document.documentElement.dataset.theme);
    } catch {
      // El tema sigue disponible aunque el navegador bloquee el almacenamiento.
    }
  }

  return (
    <button type="button" aria-label={label} title={label} onClick={toggle}
      className="theme-toggle grid size-10 shrink-0 place-items-center rounded-full border border-black/10 bg-white text-neutral-900 transition hover:bg-neutral-100">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="theme-moon" d="M21 13A9 9 0 0 1 11 3a9.1 9.1 0 1 0 10 10Z"/>
        <g className="theme-sun">
          <circle cx="12" cy="12" r="4"/>
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>
        </g>
      </svg>
    </button>
  );
}

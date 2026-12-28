import { useState } from "react";
import Link from "next/link";

import { adhesivesHref, hplBrands } from "./productNavigation";

const categories = [
  ["Laminados", "Marcas y colecciones", "M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5"],
  ["HPL", "Marcas y aplicaciones", "M3 21V5l12-3v19M15 9h6v12H3M7 8h1m3-1h1M7 13h1m3-1h1M7 18h1m3-1h1"],
  ["Adhesivos", "Kisafix", "M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13ZM9 15q0 3 3 3"],
];

export default function MobileProductMenu({ brands, loading, error, onNavigate, onBack }) {
  const [category, setCategory] = useState(null);
  const [brand, setBrand] = useState(null);
  const title = brand?.name || category || "Productos";
  const parent = brand ? category : category ? "Productos" : "Menú";
  const back = () => {
    if (brand) setBrand(null);
    else if (category) setCategory(null);
    else onBack();
  };
  const all = brand
    ? [`brand=${encodeURIComponent(brand.slug)}`, "Ver toda la marca"]
    : {
        Laminados: ["category=laminados", "Ver todos los laminados"],
        HPL: ["category=hpl", "Ver todos los HPL"],
      }[category] || ["", "Ver todos los productos"];

  const row = "flex min-h-12 w-full items-center justify-between gap-3 border-b border-black/10 py-3 text-left text-sm font-medium text-neutral-900";
  const arrow = <span aria-hidden="true" className="text-xl text-neutral-500">›</span>;
  const link = (query, label) => (
    <Link key={query} href={`/productos?${query}`} onClick={onNavigate} className={row}>
      {label}{arrow}
    </Link>
  );

  return (
    <nav id="mobile-products" aria-label="Categorías de productos" className="flex max-h-[calc(88dvh-98px-env(safe-area-inset-bottom))] flex-col px-5 pt-3">
      <div className="mx-auto h-1.5 w-12 shrink-0 rounded-full bg-neutral-300" />
      <div className="my-2 flex items-center justify-between">
        <button type="button" onClick={back} className="flex min-h-11 items-center gap-2 text-sm text-neutral-600">
          <span aria-hidden="true">←</span>{parent}
        </button>
        <button type="button" aria-label="Cerrar menú" onClick={onNavigate} className="size-10 rounded-full bg-neutral-100 text-xl">×</button>
      </div>
      <h2 aria-live="polite" className="mb-4 text-2xl font-semibold tracking-tight">{title}</h2>
      <div key={title} className="min-h-0 overflow-y-auto overscroll-contain">
        {!category && categories.map(([name, description, path]) => {
          const direct = name === "Adhesivos";
          const Item = direct ? Link : "button";
          return (
          <Item key={name} {...(direct
            ? { href: adhesivesHref, onClick: onNavigate }
            : { type: "button", onClick: () => setCategory(name) })}
            className="mb-2 flex w-full items-center gap-3 rounded-2xl bg-neutral-50 p-3 text-left">
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-violet-100 text-violet-700">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true"><path d={path}/></svg>
            </span>
            <span className="flex-1">
              <span className="block text-base font-semibold">{name}</span>
              <span className="block text-xs text-neutral-600">{description}</span>
            </span>
            {arrow}
          </Item>
          );
        })}
        {category === "Laminados" && !brand && (
          loading || error || !brands.length
            ? <p role="status" className="py-4 text-sm">{loading ? "Cargando marcas…" : error || "No hay marcas disponibles."}</p>
            : brands.map(item => (
              <button type="button" key={item.id} className={row} onClick={() => setBrand(item)}>
                {item.name}{arrow}
              </button>
            ))
        )}
        {brand?.collections?.map(item => link(`collection=${encodeURIComponent(item.slug)}`, item.name))}
        {category === "HPL" && Object.values(hplBrands).map(item => (
          <div key={item.name}>
            <h3 className="mt-3 text-xs font-semibold text-violet-700">{item.name}</h3>
            {item.applications.map(({ href, label, detail }) => (
              <Link key={href} href={href} onClick={onNavigate} className={row}>
                <span>
                  {label}
                  <span className="mt-1 block text-xs font-normal text-neutral-600">{detail}</span>
                </span>
                {arrow}
              </Link>
            ))}
          </div>
        ))}
      </div>
      <Link href={all[0] ? `/productos?${all[0]}` : "/productos"} onClick={onNavigate}
        className="mt-4 flex min-h-12 shrink-0 items-center justify-center rounded-2xl bg-black text-sm font-semibold !text-white">
        {all[1]}
      </Link>
    </nav>
  );
}

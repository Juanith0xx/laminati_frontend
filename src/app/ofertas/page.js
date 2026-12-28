import Link from "next/link";

import {
  getHomeOffers,
} from "@/components/home/OffersSection";

import {
  OfferCard,
} from "@/components/home/OffersCarousel";

export const metadata = {
  title:
    "Ofertas Laminati | Laminati World",
  description:
    "Promociones y oportunidades vigentes en laminados y superficies Laminati.",
};

export default async function OffersPage() {
  const offers =
    await getHomeOffers({
      maxItems:
        200,
      pages:
        3,
    });

  return (
    <main className="offers-section bg-white">
      <section className="border-b border-emerald-900/[0.08] bg-[#f7faf8]">
        <div className="site-container py-12 sm:py-16 lg:py-20">
          <nav className="flex items-center gap-2 text-xs text-neutral-400">
            <Link
              href="/"
              className="transition hover:text-neutral-900"
            >
              Inicio
            </Link>

            <span>/</span>

            <span className="text-emerald-700">
              Ofertas
            </span>
          </nav>

          <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <div className="mb-3 flex items-center gap-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-emerald-700">
                  Ofertas Laminati
                </p>

                <span className="h-px w-10 bg-emerald-200" />
              </div>

              <h1 className="max-w-4xl text-[clamp(3rem,6vw,6rem)] font-medium leading-[0.9] tracking-[-0.06em] text-neutral-950">
                Oportunidades seleccionadas.
              </h1>

              <p className="mt-5 max-w-2xl text-sm leading-7 text-neutral-600 sm:text-base">
                Revisa todas las promociones activas en productos Laminati.
                Los precios y condiciones se muestran según la promoción vigente.
              </p>
            </div>

            <div className="border-t border-emerald-900/[0.10] pt-5 lg:border-t-0 lg:pt-0">
              <p className="text-3xl font-semibold tracking-[-0.04em] text-emerald-700">
                {offers.length}
              </p>

              <p className="mt-1 text-xs uppercase tracking-[0.16em] text-neutral-400">
                productos en oferta
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="site-container py-10 sm:py-14 lg:py-16">
        {offers.length ===
        0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-emerald-200 bg-emerald-50/40 px-6 py-16 text-center">
            <p className="text-sm font-medium text-neutral-700">
              Actualmente no hay ofertas disponibles.
            </p>

            <Link
              href="/productos"
              className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-emerald-800"
            >
              Ver catálogo
              <span>→</span>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-4 gap-y-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-5">
            {offers.map(
              (item) => (
                <OfferCard
                  key={
                    item.product.id
                  }
                  product={
                    item.product
                  }
                  offer={
                    item.offer
                  }
                />
              )
            )}
          </div>
        )}
      </section>
    </main>
  );
}

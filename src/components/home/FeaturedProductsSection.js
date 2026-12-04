import Link from "next/link";

import {
  getPublicProducts,
} from "@/services/products.service";

import FeaturedProductsCarousel from "@/components/home/FeaturedProductsCarousel";

export default async function FeaturedProductsSection() {
  let products = [];

  try {
    const featuredResponse =
      await getPublicProducts({
        featured: true,
        in_stock: true,
        limit: 12,
      });

    products =
      featuredResponse?.products ||
      [];

    if (
      products.length ===
      0
    ) {
      const fallbackResponse =
        await getPublicProducts({
          in_stock: true,
          limit: 12,
          sort: "newest",
        });

      products =
        fallbackResponse?.products ||
        [];
    }
  } catch (error) {
    console.error(
      "Error cargando productos destacados:",
      error
    );
  }

  if (
    products.length ===
    0
  ) {
    return null;
  }

  return (
    <section
      style={{
        contentVisibility:
          "auto",
        containIntrinsicSize:
          "760px",
      }}
      className="bg-white py-14 sm:py-16 lg:py-20"
    >
      <div className="site-container">
        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between lg:mb-10">
          <div>
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.26em] text-neutral-500">
              Selección Laminati
            </p>

            <h2 className="max-w-2xl text-[clamp(2.3rem,4vw,4.4rem)] font-medium leading-[0.95] tracking-[-0.055em] text-neutral-950">
              Productos destacados
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-neutral-500 sm:text-base">
              Una selección de superficies pensadas para proyectos que buscan
              materialidad, diseño y terminaciones cuidadas.
            </p>
          </div>

          <Link
            href="/productos"
            prefetch={false}
            className="group inline-flex w-fit items-center gap-3 border-b border-black/20 pb-1 text-sm font-medium text-neutral-900 transition hover:border-black"
          >
            Ver catálogo completo

            <span className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>

        <FeaturedProductsCarousel
          products={products}
        />
      </div>
    </section>
  );
}

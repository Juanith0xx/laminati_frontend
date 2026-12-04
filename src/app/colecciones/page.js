import Link from "next/link";

import {
  getCatalogFilters,
  getProducts,
} from "@/services/products.service";

export const dynamic = "force-dynamic";

/* =========================================
   HELPERS
========================================= */

function getCollectionImage(
  collection
) {
  return (
    collection?.banner_url ||
    collection?.image_url ||
    collection?.cover_url ||
    null
  );
}

function getProductImage(
  product
) {
  return (
    product?.primary_image_url ||
    product?.primary_image?.card_url ||
    product?.primary_image?.image_url ||
    null
  );
}

function getSecondaryProductImage(
  product
) {
  return (
    product?.secondary_image_url ||
    product?.secondary_image?.card_url ||
    product?.secondary_image?.image_url ||
    null
  );
}

function getCollectionSlugFromProduct(
  product
) {
  return String(
    product?.collection_slug ||
      product?.collection?.slug ||
      ""
  )
    .trim()
    .toLowerCase();
}

function getCollectionBrand(
  collection,
  products = []
) {
  return (
    collection?.brand ||
    collection?.brand_name ||
    products?.[0]?.brand ||
    products?.[0]?.brand_name ||
    "Abet Laminati"
  );
}

function extractProducts(
  response
) {
  if (
    Array.isArray(
      response?.products
    )
  ) {
    return response.products;
  }

  if (
    Array.isArray(
      response?.data?.products
    )
  ) {
    return response.data.products;
  }

  if (
    Array.isArray(
      response?.data
    )
  ) {
    return response.data;
  }

  if (
    Array.isArray(
      response
    )
  ) {
    return response;
  }

  return [];
}

function buildProductsByCollection(
  products
) {
  const map =
    new Map();

  for (
    const product
    of products
  ) {
    const slug =
      getCollectionSlugFromProduct(
        product
      );

    if (!slug) {
      continue;
    }

    if (
      !map.has(slug)
    ) {
      map.set(
        slug,
        []
      );
    }

    map
      .get(slug)
      .push(product);
  }

  return map;
}

function getCollectionVisual(
  collection,
  collectionProducts
) {
  const explicit =
    getCollectionImage(
      collection
    );

  if (explicit) {
    return explicit;
  }

  for (
    const product
    of collectionProducts
  ) {
    const image =
      getProductImage(
        product
      ) ||
      getSecondaryProductImage(
        product
      );

    if (image) {
      return image;
    }
  }

  return null;
}

const fallbackGradients = [
  "from-[#d8cbb8] via-[#aa9276] to-[#594639]",
  "from-[#d1cec7] via-[#8e8a82] to-[#393733]",
  "from-[#899086] via-[#4d554d] to-[#1f241f]",
  "from-[#c2ad95] via-[#806b59] to-[#382d25]",
  "from-[#b99f7d] via-[#78614c] to-[#30251e]",
  "from-[#c8c4bc] via-[#8e8981] to-[#403d39]",
];

/* =========================================
   PAGE
========================================= */

export default async function CollectionsPage() {
  let collections =
    [];

  let products =
    [];

  try {
    const [
      filtersResponse,
      productsResponse,
    ] =
      await Promise.all([
        getCatalogFilters(),

        getProducts({
          category:
            "laminados",
          limit:
            100,
          sort:
            "featured",
        }),
      ]);

    const rawCollections =
      filtersResponse
        ?.filters
        ?.collections ||
      [];

    collections =
      Array.from(
        new Map(
          rawCollections.map(
            (
              collection
            ) => [
              collection.id,
              collection,
            ]
          )
        ).values()
      );

    products =
      extractProducts(
        productsResponse
      );
  } catch (error) {
    console.error(
      "Error cargando colecciones:",
      error
    );
  }

  const productsByCollection =
    buildProductsByCollection(
      products
    );

  return (
    <main className="bg-white">
      <section className="border-b border-black/[0.06] bg-[#faf9f6]">
        <div className="site-container py-14 sm:py-16 lg:py-20">
          <nav className="flex items-center gap-2 text-xs text-neutral-400">
            <Link
              href="/"
              className="transition hover:text-neutral-900"
            >
              Inicio
            </Link>

            <span>/</span>

            <span className="text-neutral-600">
              Colecciones
            </span>
          </nav>

          <div className="mt-8 grid gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:items-end">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-neutral-500">
                Abet Laminati
              </p>

              <h1 className="mt-3 max-w-4xl text-[clamp(3rem,6vw,6.2rem)] font-semibold leading-[0.9] tracking-[-0.06em] text-neutral-950">
                Colecciones
              </h1>

              <p className="mt-4 text-lg font-medium tracking-[-0.02em] text-neutral-700 sm:text-xl">
                Diseño, color y superficies.
              </p>

              <p className="mt-4 max-w-xl text-sm leading-7 text-neutral-500 sm:text-base">
                Explora las colecciones de Abet Laminati y encuentra inspiración
                para proyectos de arquitectura, mobiliario e interiorismo.
              </p>

              <span className="mt-6 block h-1 w-16 bg-[#75a928]" />
            </div>

            <div className="flex items-end justify-between gap-4 border-t border-black/[0.08] pt-5 lg:border-t-0 lg:pt-0">
              <div>
                <p className="text-3xl font-semibold tracking-[-0.04em] text-neutral-950">
                  {
                    collections.length
                  }
                </p>

                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-neutral-400">
                  colecciones
                </p>
              </div>

              <Link
                href="/productos?category=laminados"
                className="inline-flex items-center gap-2 border-b border-black/20 pb-1 text-sm font-semibold text-neutral-900 transition hover:border-black"
              >
                Ver todos los laminados

                <span>
                  →
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="site-container py-10 sm:py-14 lg:py-16">
        {collections.length ===
        0 ? (
          <div className="rounded-[1.75rem] border border-black/[0.06] bg-neutral-50 px-6 py-16 text-center">
            <p className="text-sm font-medium text-neutral-700">
              No hay colecciones disponibles en este momento.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.08] border-y border-black/[0.08]">
            {collections.map(
              (
                collection,
                index
              ) => {
                const collectionSlug =
                  String(
                    collection?.slug ||
                      ""
                  )
                    .trim()
                    .toLowerCase();

                const collectionProducts =
                  productsByCollection.get(
                    collectionSlug
                  ) ||
                  [];

                const brand =
                  getCollectionBrand(
                    collection,
                    collectionProducts
                  );

                const visual =
                  getCollectionVisual(
                    collection,
                    collectionProducts
                  );

                const reversed =
                  index %
                    2 ===
                  1;

                return (
                  <article
                    key={
                      collection.id ||
                      collection.slug
                    }
                    className="
                      grid
                      gap-6
                      py-8
                      sm:py-10
                      lg:grid-cols-2
                      lg:items-center
                      lg:gap-12
                      lg:py-12
                    "
                  >
                    <div
                      className={
                        reversed
                          ? "lg:order-2"
                          : "lg:order-1"
                      }
                    >
                      <div className="flex items-start gap-4 sm:gap-5">
                        <p className="min-w-[2.5rem] pt-1 text-2xl font-light tracking-[-0.04em] text-neutral-400 sm:text-3xl">
                          {
                            String(
                              index +
                                1
                            ).padStart(
                              2,
                              "0"
                            )
                          }
                        </p>

                        <div className="min-w-0 flex-1 border-l border-black/[0.12] pl-4 sm:pl-5">
                          <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
                            Colección
                          </p>

                          <h2 className="mt-1 text-[clamp(1.9rem,3.2vw,3.8rem)] font-semibold leading-[0.95] tracking-[-0.055em] text-neutral-950">
                            {
                              collection.name
                            }
                          </h2>

                          <p className="mt-3 text-sm font-medium text-neutral-600">
                            {
                              brand
                            }
                          </p>

                          {collectionProducts.length >
                            0 && (
                            <p className="mt-1 text-sm text-neutral-400">
                              {
                                collectionProducts.length
                              }{" "}
                              {
                                collectionProducts.length ===
                                1
                                  ? "producto"
                                  : "productos"
                              }
                            </p>
                          )}

                          <Link
                            href={`/productos?collection=${encodeURIComponent(
                              collection.slug
                            )}`}
                            className="
                              mt-6
                              inline-flex
                              min-h-11
                              items-center
                              gap-3
                              rounded-full
                              bg-black
                              px-5
                              text-sm
                              font-semibold
                              !text-white
                              transition
                              hover:translate-x-0.5
                            "
                          >
                            Explorar colección

                            <span>
                              →
                            </span>
                          </Link>
                        </div>
                      </div>
                    </div>

                    <Link
                      href={`/productos?collection=${encodeURIComponent(
                        collection.slug
                      )}`}
                      aria-label={`Explorar colección ${collection.name}`}
                      className={`
                        group
                        relative
                        block
                        overflow-hidden
                        rounded-[1.4rem]
                        bg-neutral-100
                        ${
                          reversed
                            ? "lg:order-1"
                            : "lg:order-2"
                        }
                      `}
                    >
                      <div className="relative aspect-[16/8] sm:aspect-[16/7] lg:aspect-[16/8]">
                        {visual ? (
                          <img
                            src={
                              visual
                            }
                            alt={
                              collection.name
                            }
                            loading={
                              index <
                              2
                                ? "eager"
                                : "lazy"
                            }
                            fetchPriority={
                              index ===
                              0
                                ? "high"
                                : "low"
                            }
                            decoding="async"
                            className="
                              absolute
                              inset-0
                              h-full
                              w-full
                              object-cover
                              transition-transform
                              duration-700
                              ease-out
                              group-hover:scale-[1.025]
                            "
                          />
                        ) : (
                          <div
                            className={`
                              absolute
                              inset-0
                              bg-gradient-to-br
                              ${
                                fallbackGradients[
                                  index %
                                    fallbackGradients.length
                                ]
                              }
                            `}
                          />
                        )}

                        <div className="absolute inset-0 bg-gradient-to-r from-black/[0.04] via-transparent to-black/[0.04]" />

                        <span
                          className="
                            absolute
                            right-4
                            top-4
                            flex
                            h-10
                            w-10
                            items-center
                            justify-center
                            rounded-full
                            border
                            border-black/[0.08]
                            bg-white/90
                            text-lg
                            text-neutral-900
                            backdrop-blur
                            transition
                            group-hover:bg-black
                            group-hover:text-white
                          "
                        >
                          →
                        </span>
                      </div>
                    </Link>
                  </article>
                );
              }
            )}
          </div>
        )}
      </section>
    </main>
  );
}

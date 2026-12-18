import Link from "next/link";

import {
  getPublicCatalogFilters,
  getPublicProducts,
} from "@/services/products.service";

import CollectionsCarousel from "./CollectionsCarousel";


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


function getStableProductImageUrl(
  image,
  variant = "card"
) {
  const imageId =
    String(
      image?.id || ""
    ).trim();

  if (!imageId) {
    return null;
  }

  return (
    `/media/productos/${encodeURIComponent(imageId)}/` +
    `${encodeURIComponent(variant)}`
  );
}

function getProductImage(
  product
) {
  return (
    getStableProductImageUrl(
      product?.primary_image,
      "thumbnail"
    ) ||
    product?.primary_image?.card_url ||
    product?.primary_image_url ||
    product?.primary_image?.image_url ||
    null
  );
}


function getSecondaryProductImage(
  product
) {
  return (
    getStableProductImageUrl(
      product?.secondary_image,
      "thumbnail"
    ) ||
    product?.secondary_image?.card_url ||
    product?.secondary_image_url ||
    product?.secondary_image?.image_url ||
    null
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


function isAzurroLago486(
  product
) {
  const haystack =
    [
      product?.slug,
      product?.name,
      product?.title,
      product?.sku,
      product?.internal_code,
      product?.code,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

  return (
    haystack.includes(
      "azurro lago"
    ) ||
    haystack.includes(
      "azurro-lago"
    ) ||
    /(^|[^0-9])486([^0-9]|$)/.test(
      haystack
    )
  );
}


function buildCollectionVisual(
  collection,
  collectionProducts
) {
  const explicitImage =
    getCollectionImage(
      collection
    );

  const productImages =
    collectionProducts
      .flatMap(
        (product) => [
          getProductImage(
            product
          ),
          getSecondaryProductImage(
            product
          ),
        ]
      )
      .filter(Boolean);

  const uniqueImages =
    Array.from(
      new Set(
        productImages
      )
    );

  const collectionSlug =
    String(
      collection?.slug ||
      ""
    )
      .trim()
      .toLowerCase();

  const azurroLagoProduct =
    collectionSlug ===
    "colours-mate"
      ? collectionProducts.find(
          isAzurroLago486
        )
      : null;

  const azurroLagoImage =
    azurroLagoProduct
      ? (
          getProductImage(
            azurroLagoProduct
          ) ||
          getSecondaryProductImage(
            azurroLagoProduct
          )
        )
      : null;

  const background =
    azurroLagoImage ||
    explicitImage ||
    uniqueImages[0] ||
    null;

  const samples =
    uniqueImages.filter(
      (image) =>
        image !== background
    );

  return {
    ...collection,

    visual_background:
      background,

    visual_sample_one:
      samples[0] ||
      null,

    visual_sample_two:
      samples[1] ||
      null,

    product_count:
      collectionProducts.length,

    brand:
      collection?.brand ||
      collection?.brand_name ||
      collectionProducts?.[0]
        ?.brand ||
      collectionProducts?.[0]
        ?.brand_name ||
      "Abet Laminati",
  };
}


/* =========================================
   SECTION
========================================= */

export default async function CollectionsSection() {
  let collections = [];

  try {
    const [
      filtersResponse,
      productsResponse,
    ] =
      await Promise.all([
        getPublicCatalogFilters(),

        getPublicProducts({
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

    const uniqueCollections =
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

    const products =
      extractProducts(
        productsResponse
      );

    const productsByCollection =
      buildProductsByCollection(
        products
      );

    collections =
      uniqueCollections.map(
        (
          collection
        ) => {
          const slug =
            String(
              collection?.slug ||
              ""
            )
              .trim()
              .toLowerCase();

          const collectionProducts =
            productsByCollection.get(
              slug
            ) ||
            [];

          return buildCollectionVisual(
            collection,
            collectionProducts
          );
        }
      );
  } catch (error) {
    console.error(
      "Error cargando colecciones del Home:",
      error
    );
  }

  if (
    collections.length ===
    0
  ) {
    return null;
  }

  return (
    <section aria-labelledby="colecciones-laminati" style={{ contentVisibility: "auto", containIntrinsicSize: "900px" }} className="bg-white py-16 text-neutral-950 sm:py-20 lg:py-24">

      <div className="site-container">

        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between lg:mb-10">

          <div>

            <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-neutral-500">
              Colecciones
            </p>

            <h2 id="colecciones-laminati" className="max-w-4xl text-[clamp(2.6rem,5vw,5.4rem)] font-semibold leading-[0.95] tracking-[-0.055em] text-neutral-950">
              Explora nuestras colecciones.
            </h2>

            <p className="mt-4 max-w-2xl text-sm leading-6 text-neutral-500 sm:text-base">
              Laminados de alta calidad en una amplia variedad de diseños,
              texturas y acabados para arquitectura, mobiliario y diseño de interiores.
            </p>

          </div>

          <Link
            href="/colecciones"
            prefetch={false}
            className="group flex w-fit items-center gap-2 border-b border-black/20 pb-1 text-sm font-medium text-neutral-900 transition hover:border-black"
          >
            Ver todas las colecciones

            <span className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </Link>

        </div>

        <CollectionsCarousel
          collections={
            collections
          }
        />

      </div>

    </section>
  );
}

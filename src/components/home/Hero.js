import Link from "next/link";

import {
  getPublicProducts,
} from "@/services/products.service";

import HeroLaminateMotion from "./HeroLaminateMotion";
import HeroScrambleTitle from "./HeroScrambleTitle";


/* =========================================
   TEXTURAS MANUALES DEL HERO

   Cambia solamente estos SKU para cambiar
   las 4 placas mostradas en el Hero.
========================================= */

const HERO_TEXTURE_SKUS = [
  "5747S",   // placa 1
  "5746S",   // placa 2
  "2704L",  // placa 3
  "881L",   // placa 4
];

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
    product?.primary_image?.card_url ||
    product?.primary_image_url ||
    product?.images?.[0]?.card_url ||
    getStableProductImageUrl(
      product?.primary_image,
      "card"
    ) ||
    getStableProductImageUrl(
      product?.images?.[0],
      "card"
    ) ||
    product?.primary_image?.detail_url ||
    null
  );
}

function getProductPreviewImage(
  product
) {
  return (
    product?.primary_image?.thumbnail_url ||
    product?.images?.[0]?.thumbnail_url ||
    getStableProductImageUrl(
      product?.primary_image,
      "thumbnail"
    ) ||
    getStableProductImageUrl(
      product?.images?.[0],
      "thumbnail"
    ) ||
    getProductImage(product)
  );
}


function getProductsFromResponse(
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


function normalizeSku(
  value
) {
  return String(
    value || ""
  )
    .trim()
    .toUpperCase();
}


function toTexture(
  product
) {
  if (!product) {
    return null;
  }

  const imageUrl =
    getProductImage(
      product
    );

  if (!imageUrl) {
    return null;
  }

  return {
    id:
      product.id,
    sku:
      product.sku,
    name:
      product.name,
    imageUrl,
    previewUrl:
      getProductPreviewImage(
        product
      ),
    slug:
      product.slug,
  };
}

function productSearchText(
  product
) {
  return [
    product?.name,
    product?.category,
    product?.collection,
    product?.color,
    product?.finish,
    product?.texture,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function scoreProductForSlot(
  product,
  slot
) {
  const text =
    productSearchText(
      product
    );

  const rules = {
    lightWood: [
      "apple",
      "rovere",
      "oak",
      "madera",
      "legni",
      "wood",
      "maple",
      "acero",
      "olmo",
      "douglas",
      "limba",
    ],
    darkWood: [
      "dark",
      "nero",
      "moka",
      "noir",
      "cocoa",
      "weng",
      "zebrano",
      "rovere",
      "wood",
      "madera",
      "legni",
    ],
    stone: [
      "marble",
      "marmo",
      "pietra",
      "stone",
      "cement",
      "cemento",
      "travert",
      "granito",
      "mineral",
      "speckle",
      "grey",
      "grigio",
    ],
    neutral: [
      "grey",
      "grigio",
      "beige",
      "bianco",
      "white",
      "ivory",
      "crema",
      "taupe",
      "brown",
      "colours",
    ],
  };

  const keywords =
    rules[slot] || [];

  let score = 0;

  keywords.forEach(
    (
      keyword,
      index
    ) => {
      if (
        text.includes(
          keyword
        )
      ) {
        score +=
          Math.max(
            10,
            45 -
              index * 3
          );
      }
    }
  );

  if (
    product
      ?.is_featured
  ) {
    score += 18;
  }

  if (
    product
      ?.collection
  ) {
    score += 3;
  }

  return score;
}

function pickTextureProducts(
  products
) {
  const candidates =
    products.filter(
      (
        product
      ) =>
        product
          ?.commercial_mode !==
          "PROJECT_ONLY" &&
        getProductImage(
          product
        )
    );

  const slots = [
    "lightWood",
    "darkWood",
    "stone",
    "neutral",
  ];

  const used =
    new Set();

  const selected =
    slots.map(
      (
        slot
      ) => {
        const ranked =
          [...candidates]
            .filter(
              (
                product
              ) =>
                !used.has(
                  product.id
                )
            )
            .sort(
              (
                a,
                b
              ) =>
                scoreProductForSlot(
                  b,
                  slot
                ) -
                scoreProductForSlot(
                  a,
                  slot
                )
            );

        const picked =
          ranked[0];

        if (picked) {
          used.add(
            picked.id
          );
        }

        return picked;
      }
    );

  candidates.forEach(
    (
      product
    ) => {
      if (
        selected.filter(
          Boolean
        ).length >= 4
      ) {
        return;
      }

      if (
        !used.has(
          product.id
        )
      ) {
        const emptyIndex =
          selected.findIndex(
            (
              item
            ) =>
              !item
          );

        if (
          emptyIndex !==
          -1
        ) {
          selected[
            emptyIndex
          ] =
            product;

          used.add(
            product.id
          );
        }
      }
    }
  );

  return selected
    .filter(Boolean)
    .map(
      (
        product
      ) => ({
        id:
          product.id,
        name:
          product.name,
        imageUrl:
          getProductImage(
            product
          ),
        slug:
          product.slug,
      })
    );
}

async function loadProductBySku(
  sku
) {
  try {
    const response =
      await getPublicProducts({
        search:
          sku,
        limit:
          6,
        sort:
          "featured",
      });

    const products =
      getProductsFromResponse(
        response
      );

    const normalizedSku =
      normalizeSku(
        sku
      );

    return (
      products.find(
        (
          product
        ) =>
          normalizeSku(
            product?.sku
          ) ===
            normalizedSku &&
          product
            ?.commercial_mode !==
            "PROJECT_ONLY" &&
          getProductImage(
            product
          )
      ) ||
      null
    );
  } catch (error) {
    console.error(
      `Error cargando SKU ${sku} para el Hero:`,
      error
    );

    return null;
  }
}


async function loadAutomaticFallbackProducts() {
  try {
    const [
      featuredResponse,
      newestResponse,
    ] =
      await Promise.all([
        getPublicProducts({
          in_stock:
            true,
          limit:
            24,
          sort:
            "featured",
        }),

        getPublicProducts({
          in_stock:
            true,
          limit:
            24,
          sort:
            "newest",
        }),
      ]);

    const products = [
      ...getProductsFromResponse(
        featuredResponse
      ),
      ...getProductsFromResponse(
        newestResponse
      ),
    ];

    const unique =
      Array.from(
        new Map(
          products.map(
            (
              product
            ) => [
              product.id,
              product,
            ]
          )
        ).values()
      );

    return unique.filter(
      (
        product
      ) =>
        product
          ?.commercial_mode !==
          "PROJECT_ONLY" &&
        getProductImage(
          product
        )
    );
  } catch (error) {
    console.error(
      "Error cargando fallback automático del Hero:",
      error
    );

    return [];
  }
}


async function loadHeroTextures() {
  /*
   * 1. Buscamos exactamente los SKU configurados.
   * 2. Conservamos el orden de HERO_TEXTURE_SKUS.
   * 3. Si falta un SKU o su imagen, rellenamos solo
   *    ese espacio con el selector automático anterior.
   */

  const manualProducts =
    await Promise.all(
      HERO_TEXTURE_SKUS.map(
        (
          sku
        ) =>
          loadProductBySku(
            sku
          )
      )
    );

  const usedIds =
    new Set(
      manualProducts
        .filter(Boolean)
        .map(
          (
            product
          ) =>
            product.id
        )
    );

  let fallbackProducts =
    [];

  if (
    manualProducts.some(
      (
        product
      ) =>
        !product
    )
  ) {
    fallbackProducts =
      await loadAutomaticFallbackProducts();
  }

  const automaticSelection =
    pickTextureProducts(
      fallbackProducts.filter(
        (
          product
        ) =>
          !usedIds.has(
            product.id
          )
      )
    );

  let fallbackIndex =
    0;

  const textures =
    manualProducts.map(
      (
        product,
        index
      ) => {
        if (product) {
          return toTexture(
            product
          );
        }

        const fallbackTexture =
          automaticSelection[
            fallbackIndex
          ] ||
          null;

        fallbackIndex += 1;

        if (
          !fallbackTexture
        ) {
          console.warn(
            `No se encontró el SKU ${HERO_TEXTURE_SKUS[index]} ni un fallback disponible para la placa ${index + 1}.`
          );
        }

        return fallbackTexture;
      }
    );

  return textures.filter(
    Boolean
  );
}

export default async function Hero() {
  const textures =
    await loadHeroTextures();

  return (
    <section className="relative isolate overflow-hidden border-t border-[#d4bb85]/60 bg-[#f8f4e9]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_55%,#e2e8d7_0%,transparent_58%),radial-gradient(ellipse_at_10%_12%,#fcf9f1_0%,transparent_60%)]"
      />

      <div className="site-container grid lg:min-h-[calc(100svh-72px)] items-center gap-10 py-12 md:py-16 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12 lg:py-16">

        {/* CONTENIDO */}
        <div className="relative z-10 max-w-3xl">

          <p className="mb-5 text-xs font-medium uppercase tracking-[0.32em] text-[#3d5848] sm:text-sm">
            Diseño · Arquitectura · Superficies
          </p>

          <HeroScrambleTitle />

          <p className="mt-7 max-w-xl text-base leading-7 text-neutral-700 sm:text-lg sm:leading-8">
            Explora colores, texturas y acabados para arquitectura, mobiliario y diseño de interiores.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">

            <Link
              href="/productos"
              prefetch={false}
              style={{
                color:
                  "#ffffff",
              }}
              className="inline-flex min-h-13 items-center justify-center rounded-full bg-holiday-pine px-7 text-sm font-semibold !text-white transition-colors duration-200 hover:bg-holiday-pine-hover hover:!text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-holiday-pine"
            >
              <span className="!text-white">
                Explorar catálogo
              </span>

              <span className="ml-2 !text-white">
                →
              </span>
            </Link>

            <Link
              href="/colecciones"
              prefetch={false}
              style={{
                color:
                  "#ffffff",
              }}
              className="inline-flex min-h-13 items-center justify-center rounded-full border border-holiday-red bg-holiday-red px-7 text-sm font-semibold !text-white transition-colors duration-200 hover:bg-holiday-red-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-holiday-red"
            >
              <span>
                Ver colecciones
              </span>
            </Link>

          </div>

        </div>

        {/* MUESTRAS HPL DEL CATÁLOGO */}
        <HeroLaminateMotion
          textures={
            textures
          }
        />

      </div>

    </section>
  );
}

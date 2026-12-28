import ProductCardActions from "@/components/products/ProductCardActions";
import Link from "next/link";
import { cookies } from "next/headers";
import {
  getCatalogFilters,
  getProducts,
} from "@/services/products.service";
import CollectionComingSoon from "@/components/catalog/CollectionComingSoon";
import TrackedProductLink from "@/components/analytics/TrackedProductLink";
import AbetCollectionFilter from "@/components/catalog/AbetCollectionFilter";

export const metadata = {
  title:
    "Laminados HPL, MEG, superficies y adhesivos | Laminati Chile",
  description:
    "Explora el catálogo Laminati Chile: laminados HPL Abet Laminati, MEG, superficies para arquitectura y mobiliario, y adhesivos profesionales Kisafix.",
  alternates: {
    canonical: "/productos",
  },
  openGraph: {
    title:
      "Laminados HPL, MEG, superficies y adhesivos | Laminati Chile",
    description:
      "Catálogo de laminados HPL Abet Laminati, MEG, superficies y adhesivos profesionales disponibles en Laminati Chile.",
    url: "/productos",
    siteName: "Laminati Chile",
    locale: "es_CL",
    type: "website",
  },
  twitter: {
    card: "summary",
    title:
      "Laminados HPL, MEG, superficies y adhesivos | Laminati Chile",
    description:
      "Catálogo Laminati Chile: HPL Abet Laminati, MEG, superficies y adhesivos profesionales.",
  },
};

function formatSlugLabel(value = "") {
  return value
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function serializeJsonLd(value) {
  return JSON.stringify(value).replace(
    /</g,
    "\\u003c"
  );
}

function buildPaginationHref(
  params,
  page,
  basePath = "/productos"
) {
  const searchParams =
    new URLSearchParams();

  Object.entries(
    params || {}
  ).forEach(
    ([
      key,
      value,
    ]) => {
      if (
        key === "page" ||
        key === "limit" ||
        value === undefined ||
        value === null ||
        value === ""
      ) {
        return;
      }

      if (
        Array.isArray(
          value
        )
      ) {
        value.forEach(
          (item) => {
            if (
              item !==
                undefined &&
              item !==
                null &&
              item !==
                ""
            ) {
              searchParams.append(
                key,
                String(item)
              );
            }
          }
        );

        return;
      }

      searchParams.set(
        key,
        String(value)
      );
    }
  );

  searchParams.set(
    "page",
    String(page)
  );

  const query =
    searchParams.toString();

  return query
    ? `${basePath}?${query}`
    : basePath;
}

function getPaginationItems(
  currentPage,
  totalPages
) {
  if (
    totalPages <= 7
  ) {
    return Array.from(
      {
        length:
          totalPages,
      },
      (
        _,
        index
      ) =>
        index + 1
    );
  }

  const items = [
    1,
  ];

  const start =
    Math.max(
      2,
      currentPage - 1
    );

  const end =
    Math.min(
      totalPages - 1,
      currentPage + 1
    );

  if (
    start > 2
  ) {
    items.push(
      "start-ellipsis"
    );
  }

  for (
    let page = start;
    page <= end;
    page += 1
  ) {
    items.push(
      page
    );
  }

  if (
    end <
    totalPages - 1
  ) {
    items.push(
      "end-ellipsis"
    );
  }

  items.push(
    totalPages
  );

  return items;
}

function getProductCode(product) {
  if (product?.internal_code) {
    return String(product.internal_code).trim();
  }

  const sku = String(product?.sku || "").trim();
  const numericCode = sku.match(/\d+/)?.[0];

  return numericCode || sku;
}

function normalizeActivePromotions(product) {
  let promotions = product?.active_promotions;

  if (typeof promotions === "string") {
    try {
      promotions = JSON.parse(promotions);
    } catch {
      promotions = [];
    }
  }

  if (!Array.isArray(promotions)) {
    return [];
  }

  return promotions
    .map((promotion) => {
      let tiers =
        promotion?.tiers ||
        promotion?.quantity_tiers ||
        [];

      if (typeof tiers === "string") {
        try {
          tiers = JSON.parse(tiers);
        } catch {
          tiers = [];
        }
      }

      const normalizedTiers = Array.isArray(tiers)
        ? tiers
            .map((tier) => ({
              id: tier?.id || null,
              min_quantity: Number(
                tier?.min_quantity
              ),
              unit_price: Number(
                tier?.unit_price
              ),
            }))
            .filter(
              (tier) =>
                Number.isFinite(
                  tier.min_quantity
                ) &&
                tier.min_quantity > 0 &&
                Number.isFinite(
                  tier.unit_price
                ) &&
                tier.unit_price >= 0
            )
            .sort(
              (left, right) =>
                left.min_quantity -
                right.min_quantity
            )
        : [];

      const promotionType = String(
        promotion?.promotion_type ||
          promotion?.type ||
          ""
      )
        .trim()
        .toUpperCase();

      const rawPrice =
        promotion?.promotional_price;

      const promotionalPrice =
        rawPrice === null ||
        rawPrice === undefined ||
        rawPrice === ""
          ? null
          : Number(rawPrice);

      return {
        ...promotion,
        promotion_type: promotionType,
        promotional_price:
          Number.isFinite(promotionalPrice)
            ? promotionalPrice
            : null,
        tiers: normalizedTiers,
      };
    })
    .filter(
      (promotion) =>
        promotion.promotion_type ===
          "FIXED_PRICE" ||
        promotion.promotion_type ===
          "QUANTITY_TIER"
    );
}

function getProductOfferDisplay(product) {
  const promotions =
    normalizeActivePromotions(product);

  if (promotions.length === 0) {
    return {
      hasOffer: false,
      type: null,
      fixedPrice: null,
      quantityTier: null,
    };
  }

  const quantityPromotions =
    promotions.filter(
      (promotion) =>
        promotion.promotion_type ===
        "QUANTITY_TIER"
    );

  /*
   * Regla visual consistente con la ficha:
   * si existe al menos una promoción por cantidad,
   * ocultamos visualmente las promociones fijas.
   *
   * Para la tarjeta mostramos el primer umbral
   * alcanzable. Si varias promociones comparten
   * ese mismo mínimo, gana el menor precio.
   */
  if (quantityPromotions.length > 0) {
    const candidateTiers =
      quantityPromotions
        .flatMap((promotion) =>
          promotion.tiers.map((tier) => ({
            ...tier,
            promotion_id:
              promotion.id || null,
            promotion_name:
              promotion.name || null,
            starts_at:
              promotion.starts_at || null,
            ends_at:
              promotion.ends_at || null,
          }))
        )
        .sort((left, right) => {
          if (
            left.min_quantity !==
            right.min_quantity
          ) {
            return (
              left.min_quantity -
              right.min_quantity
            );
          }

          return (
            left.unit_price -
            right.unit_price
          );
        });

    return {
      hasOffer: true,
      type: "QUANTITY_TIER",
      fixedPrice: null,
      quantityTier:
        candidateTiers[0] || null,
    };
  }

  const fixedPrices = promotions
    .filter(
      (promotion) =>
        promotion.promotion_type ===
          "FIXED_PRICE" &&
        Number.isFinite(
          Number(
            promotion.promotional_price
          )
        )
    )
    .map((promotion) => ({
      ...promotion,
      promotional_price: Number(
        promotion.promotional_price
      ),
    }))
    .sort(
      (left, right) =>
        left.promotional_price -
        right.promotional_price
    );

  return {
    hasOffer:
      fixedPrices.length > 0,
    type:
      fixedPrices.length > 0
        ? "FIXED_PRICE"
        : null,
    fixedPrice:
      fixedPrices[0] || null,
    quantityTier: null,
  };
}

function formatPrice(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return "";
  }

  return new Intl.NumberFormat(
    "es-CL",
    {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    }
  ).format(number);
}

function formatOfferValidUntil(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return null;
  }

  const formatted =
    new Intl.DateTimeFormat(
      "es-CL",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }
    ).format(date);

  return formatted.replace(
    /\./g,
    ""
  );
}

function getCleanProductName(product) {
  const code = getProductCode(product);

  let name = String(product?.name || "")
    .split("|")[0]
    .trim();

  if (code) {
    const escapedCode = code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    name = name
      .replace(new RegExp(`\\b${escapedCode}\\b`, "gi"), "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  return name || product?.name || "Producto";
}


function ProductCatalogCard({
  product,
  projectFamilyLabel = "",
}) {

              const isKisafixProduct = String(
                product?.sku || ""
              )
                .trim()
                .toUpperCase()
                .startsWith("KISAFIX-");

              const code = isKisafixProduct
                ? ""
                : getProductCode(product);

              const productName = isKisafixProduct
                ? String(product?.name || "Producto")
                    .split("|")[0]
                    .trim()
                : getCleanProductName(product);

              const isProjectOnly =
                product?.commercial_mode ===
                "PROJECT_ONLY";

              const offerDisplay =
                isProjectOnly
                  ? {
                      hasOffer: false,
                      type: null,
                      fixedPrice: null,
                      quantityTier: null,
                    }
                  : getProductOfferDisplay(
                      product
                    );

              const imageUrl =
                product?.primary_image?.card_url ||
                product?.primary_image_url ||
                null;

              const imageAlt =
                product?.primary_image?.alt_text ||
                product?.primary_image_alt ||
                product?.name ||
                "Producto Laminati";

              return (
                <article
                  className={isProjectOnly ? "min-w-0 project-only" : "min-w-0"}
                  data-offer={offerDisplay.hasOffer || undefined}
                >
                <TrackedProductLink
                  href={`/productos/${product.slug}`}
                  className="group block min-w-0"
                  productId={product.id}
                  productCode={
                    product?.internal_code ||
                    product?.sku ||
                    code ||
                    ""
                  }
                  collectionSlug={
                    product?.collection_slug ||
                    product?.collection ||
                    ""
                  }
                  metadata={{
                    product_name:
                      productName,
                    product_slug:
                      product?.slug ||
                      null,
                    brand:
                      product?.brand ||
                      null,
                    finish:
                      product?.finish ||
                      null,
                  }}
                >
                  <div
                    className={`relative aspect-[2/3] overflow-hidden rounded-[1.5rem] bg-[#f3f2ee] shadow-[0_5px_14px_rgba(0,0,0,0.08)] transition-shadow duration-300 ${
                      isProjectOnly
                        ? "ring-1 ring-emerald-200 group-hover:ring-emerald-300"
                        : offerDisplay.hasOffer
                          ? "ring-1 ring-emerald-200 group-hover:ring-emerald-300"
                          : ""
                    }`}
                  >
                    {isProjectOnly && (
                      <span
                        className="
                          pointer-events-none
                          absolute
                          right-3
                          top-3
                          z-20
                          inline-flex
                          min-h-7
                          items-center
                          rounded-full
                          border
                          border-emerald-200
                          bg-emerald-50/95
                          px-3
                          text-[10px]
                          font-semibold
                          uppercase
                          tracking-[0.08em]
                          text-emerald-700
                          shadow-[0_4px_14px_rgba(0,0,0,0.08)]
                          backdrop-blur-sm
                          sm:right-4
                          sm:top-4
                        "
                      >
                        A pedido
                      </span>
                    )}

                    {offerDisplay.hasOffer && (
                      <span
                        className="
                          pointer-events-none
                          absolute
                          right-3
                          top-3
                          z-20
                          inline-flex
                          min-h-7
                          items-center
                          rounded-full
                          border
                          border-emerald-200
                          bg-emerald-50/95
                          px-3
                          text-[10px]
                          font-semibold
                          tracking-[-0.01em]
                          text-emerald-700
                          shadow-[0_4px_14px_rgba(0,0,0,0.08)]
                          backdrop-blur-sm
                          sm:right-4
                          sm:top-4
                        "
                      >
                        En oferta
                      </span>
                    )}
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={imageAlt}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.025]"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center px-5 text-center">
                        <div>
                          <p className="text-xs font-semibold tracking-[0.18em] text-neutral-400">
                            LAMINATI
                          </p>

                          <p className="mt-2 text-[9px] uppercase tracking-[0.16em] text-neutral-300">
                            Imagen próximamente
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all duration-300 ease-out group-hover:bg-black/15 group-hover:opacity-100">
                      <span className="translate-y-3 rounded-full bg-white px-6 py-3 text-xs font-semibold tracking-[0.06em] text-neutral-950 shadow-[0_10px_30px_rgba(0,0,0,0.18)] transition-all duration-300 ease-out group-hover:translate-y-0">
                        {isProjectOnly
                          ? "Ver proyecto"
                          : "Ver Stock"}
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 truncate text-sm leading-5 text-neutral-800 sm:text-[15px]">
                    {code && (
                      <span className="font-semibold text-neutral-950">
                        {code}{" "}
                      </span>
                    )}

                    <span>{productName}</span>
                  </p>

                  {isProjectOnly && (
                    <div className="mt-1.5">
                      <p className="text-xs font-semibold text-emerald-700 sm:text-[13px]">
                        A pedido · Para proyectos
                      </p>

                      {(projectFamilyLabel ||
                        product?.project_family_name ||
                        product?.collection) && (
                        <p className="mt-0.5 text-[10px] text-neutral-400 sm:text-[11px]">
                          {projectFamilyLabel ||
                            product?.project_family_name ||
                            product?.collection}
                        </p>
                      )}
                    </div>
                  )}

                  {offerDisplay.type ===
                    "FIXED_PRICE" &&
                    offerDisplay.fixedPrice && (
                      <div className="mt-1.5">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          <span className="text-xs text-neutral-400 line-through">
                            {formatPrice(
                              product?.base_price
                            )}
                          </span>

                          <span className="text-sm font-semibold text-emerald-700">
                            {formatPrice(
                              offerDisplay
                                .fixedPrice
                                .promotional_price
                            )}
                          </span>
                        </div>

                        {formatOfferValidUntil(
                          offerDisplay
                            .fixedPrice
                            .ends_at
                        ) && (
                          <p className="mt-0.5 text-[10px] font-medium text-neutral-400 sm:text-[11px]">
                            Válido hasta{" "}
                            {formatOfferValidUntil(
                              offerDisplay
                                .fixedPrice
                                .ends_at
                            )}
                          </p>
                        )}
                      </div>
                    )}

                  {offerDisplay.type ===
                    "QUANTITY_TIER" &&
                    offerDisplay.quantityTier && (
                      <div className="mt-1.5">
                        <p className="text-xs font-medium leading-5 text-emerald-700 sm:text-[13px]">
                          Desde{" "}
                          {
                            offerDisplay
                              .quantityTier
                              .min_quantity
                          }{" "}
                          {Number(
                            offerDisplay
                              .quantityTier
                              .min_quantity
                          ) === 1
                            ? "lámina"
                            : "láminas"}
                          {" · "}
                          {formatPrice(
                            offerDisplay
                              .quantityTier
                              .unit_price
                          )}{" "}
                          c/u
                        </p>

                        {formatOfferValidUntil(
                          offerDisplay
                            .quantityTier
                            .ends_at
                        ) && (
                          <p className="mt-0.5 text-[10px] font-medium text-neutral-400 sm:text-[11px]">
                            Válido hasta{" "}
                            {formatOfferValidUntil(
                              offerDisplay
                                .quantityTier
                                .ends_at
                            )}
                          </p>
                        )}
                      </div>
                    )}
                </TrackedProductLink>
                {product.slug && <ProductCardActions imageId={product.primary_image?.id} slug={product.slug} name={productName} />}
                </article>
              );
            
}


function normalizeCollectionSlug(value = "") {
  return String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getResponsiveLaminateGroups(products = []) {
  const groups = new Map();

  products.forEach((product) => {
    const collectionName =
      String(
        product?.collection ||
        product?.collection_name ||
        "Sin colección"
      ).trim() || "Sin colección";

    const collectionSlug =
      String(
        product?.collection_slug ||
        normalizeCollectionSlug(collectionName)
      ).trim() || "sin-coleccion";

    if (!groups.has(collectionSlug)) {
      groups.set(collectionSlug, {
        slug: collectionSlug,
        name: collectionName,
        products: [],
      });
    }

    groups.get(collectionSlug).products.push(product);
  });

  return Array.from(groups.values()).sort((left, right) => {
    if (left.slug === "sin-coleccion") {
      return 1;
    }

    if (right.slug === "sin-coleccion") {
      return -1;
    }

    return left.name.localeCompare(
      right.name,
      "es",
      {
        sensitivity: "base",
      }
    );
  });
}

function normalizeProjectFamilyCode(
  value
) {
  return String(
    value || ""
  )
    .trim()
    .toUpperCase();
}

function getLabgradeGroups(
  products
) {
  const definitions = [
    {
      code: "LABGRADE",
      title:
        "Colección Labgrade",
      subtitle:
        "Superficies técnicas para laboratorios",
    },
    {
      code:
        "LABGRADE_PLUS",
      title:
        "Colección Labgrade Plus",
      subtitle:
        "Disponible solo en el formato 3660 × 1590 mm",
    },
  ];

  return definitions
    .map(
      (
        definition
      ) => ({
        ...definition,
        products:
          products.filter(
            (
              product
            ) =>
              normalizeProjectFamilyCode(
                product
                  ?.project_family_code
              ) ===
              definition.code
          ),
      })
    )
    .filter(
      (
        group
      ) =>
        group.products
          .length > 0
    );
}

function isTechnicalProductSearch(value = "") {
  return /^(STRAT|LAB|MEG)-/i.test(
    String(value || "").trim()
  );
}

export default async function ProductsPage({
  searchParams,
  routeConfig = null,
}) {
  const params = await searchParams;

  const application =
    params?.application || "";

  const fixedQuery =
    routeConfig?.query || {};

  const catalogLimit =
    Math.min(
      Math.max(
        Number.parseInt(
          routeConfig?.limit,
          10
        ) || 30,
        1
      ),
      100
    );

  const currentPage =
    Math.max(
      Number.parseInt(
        params?.page,
        10
      ) || 1,
      1
    );

  const query = {
    /*
     * Las landings SEO fijan sus filtros mediante
     * routeConfig.query. El catálogo general mantiene
     * el comportamiento actual basado en searchParams.
     */
    category:
      fixedQuery.category !== undefined
        ? fixedQuery.category
        : (
            application ||
            params?.category ||
            ""
          ),
    brand:
      fixedQuery.brand !== undefined
        ? fixedQuery.brand
        : (params?.brand || ""),
    collection:
      fixedQuery.collection !== undefined
        ? fixedQuery.collection
        : (params?.collection || ""),
    abet_collection:
      fixedQuery.abet_collection !== undefined
        ? fixedQuery.abet_collection
        : (params?.abet_collection || ""),
    finish:
      fixedQuery.finish !== undefined
        ? fixedQuery.finish
        : (params?.finish || ""),
    strat_code:
      params?.strat_code || "",
    search:
      fixedQuery.search !== undefined
        ? fixedQuery.search
        : (params?.search || ""),
    sort:
      fixedQuery.sort !== undefined
        ? fixedQuery.sort
        : (params?.sort || "featured"),
    in_stock:
      fixedQuery.in_stock !== undefined
        ? fixedQuery.in_stock
        : (params?.in_stock || ""),
    page: currentPage,
    limit: catalogLimit,
  };

  const showAbetCollectionFilter =
    routeConfig?.key === "laminados" ||
    (
      String(params?.category || "").toLowerCase() === "hpl" &&
      String(params?.brand || "").toLowerCase() === "abet-laminati" &&
      String(params?.application || "").toLowerCase() === "stratificato"
    );

  let products = [];
  let pagination = null;
  let abetCollections = [];
  let errorMessage = "";

  try {
    let requestOptions = {};

    /*
     * Solo las búsquedas técnicas necesitan reenviar
     * la cookie desde el Server Component a Railway.
     * El catálogo público normal no se vuelve dinámico
     * por sesión y conserva su ruta rápida habitual.
     */
    if (
      isTechnicalProductSearch(
        query.search
      )
    ) {
      const cookieStore =
        await cookies();

      const cookieHeader =
        cookieStore
          .getAll()
          .map(
            ({ name, value }) =>
              `${name}=${value}`
          )
          .join("; ");

      if (cookieHeader) {
        requestOptions = {
          headers: {
            cookie: cookieHeader,
          },
        };
      }
    }

    const response = await getProducts(
      query,
      requestOptions
    );

    if (response?.success) {
      products = Array.isArray(response.products)
        ? response.products
        : [];

      pagination = response.pagination || null;
    } else {
      errorMessage =
        response?.message ||
        "No fue posible cargar los productos.";
    }
  } catch (error) {
    console.error("Error cargando catálogo:", error);

    errorMessage =
      "No fue posible cargar los productos.";
  }

  /*
   * Vista responsive de /productos:
   * móvil/tablet muestra exclusivamente Laminados/HPL.
   *
   * Para que cada colección pueda mostrar TODOS sus productos
   * en un carrusel horizontal, cargamos todas las páginas de
   * la categoría "laminados" (máximo 100 por request).
   *
   * Desktop mantiene el catálogo original sin cambios.
   */
  const useResponsiveLaminateCatalog =
    !routeConfig;

  let responsiveLaminateProducts = [];
  let responsiveLaminateError = "";

  if (useResponsiveLaminateCatalog) {
    try {
      const responsiveBaseQuery = {
        ...query,
        category: "laminados",
        in_stock: true,
        sort: query.sort || "featured",
        page: 1,
        limit: 100,
      };

      const firstResponsiveResponse =
        await getProducts(
          responsiveBaseQuery
        );

      if (
        firstResponsiveResponse?.success
      ) {
        const firstPageProducts =
          Array.isArray(
            firstResponsiveResponse.products
          )
            ? firstResponsiveResponse.products
            : [];

        const responsiveTotalPages =
          Math.max(
            Number(
              firstResponsiveResponse
                ?.pagination
                ?.total_pages
            ) || 1,
            1
          );

        let remainingProducts = [];

        if (
          responsiveTotalPages > 1
        ) {
          const pageRequests =
            Array.from(
              {
                length:
                  responsiveTotalPages -
                  1,
              },
              (
                _,
                index
              ) =>
                getProducts({
                  ...responsiveBaseQuery,
                  page:
                    index +
                    2,
                })
            );

          const pageResponses =
            await Promise.all(
              pageRequests
            );

          remainingProducts =
            pageResponses.flatMap(
              (
                response
              ) =>
                response?.success &&
                Array.isArray(
                  response.products
                )
                  ? response.products
                  : []
            );
        }

        responsiveLaminateProducts =
          [
            ...firstPageProducts,
            ...remainingProducts,
          ];
      } else {
        responsiveLaminateError =
          firstResponsiveResponse?.message ||
          "No fue posible cargar los laminados.";
      }
    } catch (error) {
      console.error(
        "Error cargando laminados responsive:",
        error
      );

      responsiveLaminateError =
        "No fue posible cargar los laminados.";
    }
  }

  if (showAbetCollectionFilter) {
    try {
      const filtersResponse =
        await getCatalogFilters();

      if (filtersResponse?.success) {
        abetCollections =
          Array.isArray(
            filtersResponse
              ?.filters
              ?.abet_collections
          )
            ? filtersResponse.filters
                .abet_collections
            : [];
      }
    } catch (error) {
      // El catálogo debe seguir funcionando aunque
      // falle temporalmente la carga del filtro Abet.
      console.error(
        "Error cargando colecciones Abet:",
        error
      );
    }
  }

  const firstProduct = products[0] || null;

  const collectionTitle =
    firstProduct?.collection ||
    (query.collection
      ? formatSlugLabel(query.collection)
      : "");

  const brandTitle =
    firstProduct?.brand ||
    (query.brand
      ? formatSlugLabel(query.brand)
      : "");

  // Nombre comercial visible solo en la vista STRATIFICATO.
  // No modifica la colección almacenada ni sus filtros.
  const isStratificatoCatalog =
    String(params?.category || "").toLowerCase() === "hpl" &&
    String(params?.brand || "").toLowerCase() === "abet-laminati" &&
    String(params?.application || "").toLowerCase() === "stratificato";

  const visibleCollectionTitle = isStratificatoCatalog
    ? "Decorativos de Interior"
    : collectionTitle;

  const pageTitle =
    isStratificatoCatalog
      ? "Decorativos de Interior"
      : routeConfig?.heading ||
        (
          collectionTitle
            ? collectionTitle
            : brandTitle
              ? brandTitle
              : "Productos"
        );

  const totalPages =
    Number(
      pagination
        ?.total_pages
    ) || 0;

  const activePage =
    Number(
      pagination
        ?.page
    ) ||
    currentPage;

  const totalProducts =
    Number(
      pagination
        ?.total
    ) || 0;

  const firstVisibleProduct =
    totalProducts > 0
      ? (
          activePage - 1
        ) *
          catalogLimit +
        1
      : 0;

  const lastVisibleProduct =
    totalProducts > 0
      ? Math.min(
          activePage *
            catalogLimit,
          totalProducts
        )
      : 0;

  const paginationItems =
    getPaginationItems(
      activePage,
      totalPages
    );

  const paginationBasePath =
    routeConfig?.path ||
    "/productos";

  const paginationSourceParams =
    routeConfig?.key === "laminados"
      ? params
      : routeConfig
        ? {}
        : params;

  const structuredData =
    routeConfig
      ? (() => {
          const siteUrl =
            "https://laminati.cl";

          const pageSuffix =
            activePage > 1
              ? `?page=${activePage}`
              : "";

          const currentUrl =
            `${siteUrl}${routeConfig.path}${pageSuffix}`;

          const breadcrumbEntries = [
            {
              name: "Inicio",
              path: "/",
            },
            {
              name: "Productos",
              path: "/productos",
            },
            ...(
              Array.isArray(
                routeConfig.breadcrumbs
              )
                ? routeConfig.breadcrumbs
                : []
            ),
          ];

          const collectionPage = {
            "@context":
              "https://schema.org",
            "@type":
              "CollectionPage",
            "@id":
              `${currentUrl}#collection`,
            url:
              currentUrl,
            name:
              routeConfig.heading,
            description:
              routeConfig.description,
            inLanguage:
              "es-CL",
            publisher: {
              "@id":
                `${siteUrl}/#organization`,
            },
          };

          const breadcrumbList = {
            "@context":
              "https://schema.org",
            "@type":
              "BreadcrumbList",
            itemListElement:
              breadcrumbEntries.map(
                (
                  item,
                  index
                ) => ({
                  "@type":
                    "ListItem",
                  position:
                    index + 1,
                  name:
                    item.name,
                  item:
                    `${siteUrl}${item.path}`,
                })
              ),
          };

          const itemList =
            products.length > 0
              ? {
                  "@context":
                    "https://schema.org",
                  "@type":
                    "ItemList",
                  name:
                    routeConfig.heading,
                  numberOfItems:
                    totalProducts ||
                    products.length,
                  itemListElement:
                    products.map(
                      (
                        product,
                        index
                      ) => ({
                        "@type":
                          "ListItem",
                        position:
                          (
                            activePage -
                            1
                          ) *
                            catalogLimit +
                          index +
                          1,
                        url:
                          `${siteUrl}/productos/${encodeURIComponent(
                            product.slug
                          )}`,
                        name:
                          product.name,
                      })
                    ),
                }
              : null;

          return [
            collectionPage,
            breadcrumbList,
            itemList,
          ].filter(Boolean);
        })()
      : [];

  const isLabgradeCollection =
    products.some(
      (
        product
      ) =>
        [
          "LABGRADE",
          "LABGRADE_PLUS",
        ].includes(
          normalizeProjectFamilyCode(
            product
              ?.project_family_code
          )
        )
    ) &&
    (
      query.collection ===
        "cubiertas-de-laboratorio" ||
      firstProduct
        ?.collection_slug ===
        "cubiertas-de-laboratorio" ||
      collectionTitle ===
        "Cubiertas de Laboratorio"
    );

  const labgradeGroups =
    isLabgradeCollection
      ? getLabgradeGroups(
          products
        )
      : [];

  const responsiveLaminateGroups =
    getResponsiveLaminateGroups(
      responsiveLaminateProducts
    );

  const responsiveLaminateTotalProducts =
    responsiveLaminateProducts.length;

  const showKarikalComingSoon =
    !routeConfig &&
    String(
      query.brand ||
      ""
    )
      .trim()
      .toLowerCase() ===
      "karikal" &&
    products.length === 0;

  return (
    <>
      {structuredData.map(
        (
          item,
          index
        ) => (
          <script
            key={`catalog-jsonld-${index}`}
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html:
                serializeJsonLd(
                  item
                ),
            }}
          />
        )
      )}

      <main className="bg-white">
      <div className="mx-auto max-w-[1900px] px-5 pb-20 pt-10 sm:px-8 lg:px-10 lg:pb-28 lg:pt-14">
        {useResponsiveLaminateCatalog ? (
          <div className="mb-8 lg:hidden">
            <nav className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
              <Link
                href="/"
                className="transition-colors hover:text-neutral-950"
              >
                Inicio
              </Link>

              <span>/</span>

              <span>Productos</span>
            </nav>

            <div className="mt-5 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                  Catálogo
                </p>

                <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-neutral-950 sm:text-4xl">
                  Laminados
                </h1>
              </div>

              <p className="text-sm text-neutral-400">
                {responsiveLaminateTotalProducts}{" "}
                {responsiveLaminateTotalProducts === 1
                  ? "producto"
                  : "productos"}
              </p>
            </div>
          </div>
        ) : null}

        <div className={`mb-8 sm:mb-10 ${
          useResponsiveLaminateCatalog
            ? "hidden lg:block"
            : ""
        }`}>
          <nav className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
            <Link
              href="/"
              className="transition-colors hover:text-neutral-950"
            >
              Inicio
            </Link>

            <span>/</span>

            <Link
              href="/productos"
              className="transition-colors hover:text-neutral-950"
            >
              Productos
            </Link>

            {routeConfig ? (
              (routeConfig.breadcrumbs || []).map(
                (
                  item,
                  index
                ) => (
                  <span
                    key={`${item.path}-${index}`}
                    className="contents"
                  >
                    <span>/</span>
                    {index <
                    routeConfig.breadcrumbs.length -
                      1 ? (
                      <Link
                        href={item.path}
                        className="transition-colors hover:text-neutral-950"
                      >
                        {item.name}
                      </Link>
                    ) : (
                      <span>
                        {item.name}
                      </span>
                    )}
                  </span>
                )
              )
            ) : (
              <>
                {brandTitle && (
                  <>
                    <span>/</span>
                    <span>{brandTitle}</span>
                  </>
                )}

                {visibleCollectionTitle && (
                  <>
                    <span>/</span>
                    <span>{visibleCollectionTitle}</span>
                  </>
                )}
              </>
            )}
          </nav>

          {!isLabgradeCollection && (
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                {routeConfig?.eyebrow || "Colección"}
              </p>

              <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-neutral-950 sm:text-4xl">
                {pageTitle}
              </h1>

              {routeConfig?.intro && (
                <p className="mt-4 max-w-3xl text-sm leading-6 text-neutral-500 sm:text-[15px] sm:leading-7">
                  {routeConfig.intro}
                </p>
              )}
            </div>

            {pagination?.total !== undefined && (
              <p className="text-sm text-neutral-400">
                {pagination.total}{" "}
                {pagination.total === 1
                  ? "producto"
                  : "productos"}
              </p>
            )}
          </div>
          )}

        </div>

        {showAbetCollectionFilter &&
          abetCollections.length > 0 && (
            <div className="mb-8 sm:mb-10">
              <AbetCollectionFilter
                collections={abetCollections}
                value={query.abet_collection}
                searchValue={params?.strat_code || params?.search || ""}
                basePath={paginationBasePath}
                params={params}
              />
            </div>
          )}

        {useResponsiveLaminateCatalog ? (
          <div className="lg:hidden">
            {responsiveLaminateError ? (
              <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-5 text-sm text-red-700">
                {responsiveLaminateError}
              </div>
            ) : responsiveLaminateProducts.length === 0 ? (
              <div className="rounded-2xl border border-black/5 bg-neutral-50 px-6 py-12 text-center">
                <p className="text-sm font-medium text-neutral-700">
                  No hay laminados disponibles.
                </p>

                <p className="mt-2 text-xs leading-5 text-neutral-400">
                  Los productos deben estar activos y publicados para aparecer
                  en el catálogo público.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-12 sm:space-y-14">
                  {responsiveLaminateGroups.map(
                    (group) => (
                      <section
                        key={group.slug}
                      >
                        <div className="mb-5 flex items-end justify-between gap-4">
                          <div>
                            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                              Colección
                            </p>

                            <h2 className="mt-1 text-2xl font-semibold tracking-[-0.04em] text-neutral-950 sm:text-3xl">
                              {group.name}
                            </h2>
                          </div>

                          <p className="shrink-0 text-xs text-neutral-400">
                            {group.products.length}{" "}
                            {group.products.length === 1
                              ? "producto"
                              : "productos"}
                          </p>
                        </div>

                        <div
                          className="
                            -mx-5
                            overflow-x-auto
                            overscroll-x-contain
                            px-5
                            pb-3
                            sm:-mx-8
                            sm:px-8
                            [scrollbar-width:none]
                            [&::-webkit-scrollbar]:hidden
                          "
                        >
                          <div className="flex snap-x snap-mandatory gap-4 sm:gap-5">
                            {group.products.map(
                              (product) => (
                                <div
                                  key={product.id}
                                  className="
                                    w-[46vw]
                                    min-w-[46vw]
                                    max-w-[220px]
                                    snap-start
                                    sm:w-[30vw]
                                    sm:min-w-[30vw]
                                    sm:max-w-[240px]
                                  "
                                >
                                  <ProductCatalogCard
                                    product={product}
                                  />
                                </div>
                              )
                            )}
                          </div>
                        </div>

                        {group.products.length > 2 ? (
                          <div className="mt-2 flex items-center gap-2 text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                            <span>Desliza</span>
                            <span aria-hidden="true">
                              ←
                            </span>
                            <span aria-hidden="true">
                              →
                            </span>
                          </div>
                        ) : null}
                      </section>
                    )
                  )}
                </div>
              </>
            )}
          </div>
        ) : null}

        <div
          className={
            useResponsiveLaminateCatalog
              ? "hidden lg:block"
              : ""
          }
        >
        {errorMessage ? (
          <div className="rounded-2xl border border-red-100 bg-red-50 px-5 py-5 text-sm text-red-700">
            {errorMessage}
          </div>
        ) : showKarikalComingSoon ? (
          <CollectionComingSoon
            brand="Karikal"
            logo="/images/brands/karikal-logo.png"
            title="Colección en preparación"
            description="Estamos preparando nuestra selección de superficies Karikal para incorporarla próximamente al catálogo."
            productsHref="/colecciones"
            contactHref="/contacto"
          />
        ) : products.length === 0 ? (
          <div className="rounded-2xl border border-black/5 bg-neutral-50 px-6 py-12 text-center">
            <p className="text-sm font-medium text-neutral-700">
              No hay productos disponibles en esta colección.
            </p>

            <p className="mt-2 text-xs leading-5 text-neutral-400">
              Los productos deben estar activos y publicados para aparecer
              en el catálogo público.
            </p>
          </div>
        ) : (
          <>
            {isLabgradeCollection ? (

              <div className="space-y-16 sm:space-y-20">

                {labgradeGroups.map(
                  (
                    group
                  ) => (

                    <section
                      key={
                        group.code
                      }
                    >

                      <div className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-8">

                        <div>

                          <h2 className="text-3xl font-semibold tracking-[-0.045em] text-neutral-950 sm:text-4xl">

                            {group.title}

                          </h2>

                          <p className="mt-2 text-sm italic text-neutral-500 sm:text-base">

                            {group.subtitle}

                          </p>

                        </div>

                        <p className="text-sm text-neutral-400">

                          {
                            group
                              .products
                              .length
                          }{" "}

                          {group
                            .products
                            .length === 1
                            ? "producto"
                            : "productos"}

                        </p>

                      </div>

                      <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">

                        {group.products.map(
                          (
                            product
                          ) => (

                            <ProductCatalogCard
                              key={
                                product.id
                              }
                              product={
                                product
                              }
                              projectFamilyLabel={
                                product
                                  ?.project_family_name ||
                                (
                                  group.code ===
                                  "LABGRADE_PLUS"
                                    ? "Labgrade Plus"
                                    : "Labgrade"
                                )
                              }
                            />

                          )
                        )}

                      </div>

                    </section>

                  )
                )}

              </div>

            ) : (

              <section className="grid grid-cols-2 gap-x-4 gap-y-9 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">

                {products.map(
                  (
                    product
                  ) => (

                    <ProductCatalogCard
                      key={
                        product.id
                      }
                      product={
                        product
                      }
                    />

                  )
                )}

              </section>

            )}

            {totalPages > 1 && (
              <div className="mt-14 flex flex-col items-center gap-4 sm:mt-16">

                <p className="text-xs font-medium text-neutral-500">
                  Mostrando{" "}
                  <span className="font-medium text-neutral-600">
                    {firstVisibleProduct}
                  </span>
                  {" – "}
                  <span className="font-medium text-neutral-600">
                    {lastVisibleProduct}
                  </span>
                  {" de "}
                  <span className="font-medium text-neutral-600">
                    {totalProducts}
                  </span>
                  {" productos"}
                </p>

                <nav
                  aria-label="Paginación del catálogo"
                  className="catalog-pagination flex flex-wrap items-center justify-center gap-2"
                >

                  {pagination
                    ?.has_previous_page ? (

                    <Link
                      href={buildPaginationHref(
                        paginationSourceParams,
                        activePage - 1,
                        paginationBasePath
                      )}
                      className="
                        inline-flex
                        h-10
                        items-center
                        justify-center
                        rounded-full
                        border
                        border-neutral-300
                        bg-white
                        px-4
                        text-xs
                        font-semibold
                        text-neutral-700
                        transition
                        hover:border-emerald-300
                        hover:bg-emerald-50
                        hover:text-emerald-800
                      "
                    >
                      ← Anterior
                    </Link>

                  ) : (

                    <span
                      aria-disabled="true"
                      className="
                        inline-flex
                        h-10
                        cursor-not-allowed
                        items-center
                        justify-center
                        rounded-full
                        border
                        border-neutral-200
                        bg-neutral-100
                        px-4
                        text-xs
                        font-semibold
                        text-neutral-400
                      "
                    >
                      ← Anterior
                    </span>

                  )}

                  {paginationItems.map(
                    (
                      item
                    ) => {

                      if (
                        typeof item !==
                        "number"
                      ) {
                        return (
                          <span
                            key={item}
                            className="flex h-10 min-w-8 items-center justify-center px-1 text-sm font-medium text-neutral-400"
                          >
                            …
                          </span>
                        );
                      }

                      const isActive =
                        item ===
                        activePage;

                      return (
                        <Link
                          key={item}
                          href={buildPaginationHref(
                            paginationSourceParams,
                            item,
                            paginationBasePath
                          )}
                          aria-current={
                            isActive
                              ? "page"
                              : undefined
                          }
                          className={`inline-flex h-10 min-w-10 items-center justify-center rounded-full border px-3 text-xs font-semibold transition ${
                            isActive
                              ? "border-emerald-700 bg-emerald-700 text-white shadow-sm"
                              : "border-neutral-300 bg-white text-neutral-700 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
                          }`}
                        >
                          {item}
                        </Link>
                      );
                    }
                  )}

                  {pagination
                    ?.has_next_page ? (

                    <Link
                      href={buildPaginationHref(
                        paginationSourceParams,
                        activePage + 1,
                        paginationBasePath
                      )}
                      className="
                        inline-flex
                        h-10
                        items-center
                        justify-center
                        rounded-full
                        border
                        border-neutral-300
                        bg-white
                        px-4
                        text-xs
                        font-semibold
                        text-neutral-700
                        transition
                        hover:border-emerald-300
                        hover:bg-emerald-50
                        hover:text-emerald-800
                      "
                    >
                      Siguiente →
                    </Link>

                  ) : (

                    <span
                      aria-disabled="true"
                      className="
                        inline-flex
                        h-10
                        cursor-not-allowed
                        items-center
                        justify-center
                        rounded-full
                        border
                        border-neutral-200
                        bg-neutral-100
                        px-4
                        text-xs
                        font-semibold
                        text-neutral-400
                      "
                    >
                      Siguiente →
                    </span>

                  )}

                </nav>

                <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-neutral-400">
                  Página {activePage} de {totalPages}
                </p>

              </div>
            )}
          </>
        )}
        </div>
      </div>
      </main>
    </>
  );
}

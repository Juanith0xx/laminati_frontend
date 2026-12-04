import Link from "next/link";

import {
  getPublicProducts,
} from "@/services/products.service";

import OffersCarousel from "@/components/home/OffersCarousel";

function toNumber(value) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : null;
}

function normalizePromotions(product) {
  let promotions =
    product?.active_promotions;

  if (
    typeof promotions ===
    "string"
  ) {
    try {
      promotions =
        JSON.parse(promotions);
    } catch {
      promotions = [];
    }
  }

  return Array.isArray(promotions)
    ? promotions
    : [];
}

function getPromotionEndDate(
  promotions
) {
  const dates =
    promotions
      .map(
        (promotion) =>
          promotion?.ends_at ||
          promotion?.end_date ||
          null
      )
      .filter(Boolean);

  if (
    dates.length === 0
  ) {
    return null;
  }

  return dates.sort()[0];
}

function getPercentageValue(
  promotion
) {
  const candidates = [
    promotion?.percentage,
    promotion?.discount_percentage,
    promotion?.discount_percent,
    promotion?.discount_value,
    promotion?.percentage_value,
    promotion?.value,
  ];

  for (
    const candidate
    of candidates
  ) {
    const value =
      toNumber(candidate);

    if (
      value !== null &&
      value > 0 &&
      value <= 100
    ) {
      return value;
    }
  }

  return null;
}

function getOfferDisplay(
  product
) {
  const promotions =
    normalizePromotions(
      product
    );

  const basePrice =
    toNumber(
      product?.base_price
    );

  const finalPrice =
    toNumber(
      product?.final_price
    );

  const quantityCandidates =
    [];

  const fixedCandidates =
    [];

  const percentageCandidates =
    [];

  promotions.forEach(
    (promotion) => {
      const type =
        String(
          promotion?.promotion_type ||
          ""
        )
          .trim()
          .toUpperCase();

      if (
        type ===
        "QUANTITY_TIER"
      ) {
        let tiers =
          promotion?.tiers ||
          promotion?.quantity_tiers ||
          [];

        if (
          typeof tiers ===
          "string"
        ) {
          try {
            tiers =
              JSON.parse(tiers);
          } catch {
            tiers = [];
          }
        }

        if (
          Array.isArray(tiers)
        ) {
          tiers.forEach(
            (tier) => {
              const minQuantity =
                toNumber(
                  tier?.min_quantity
                );

              const unitPrice =
                toNumber(
                  tier?.unit_price
                );

              if (
                minQuantity !== null &&
                minQuantity > 0 &&
                unitPrice !== null &&
                unitPrice > 0
              ) {
                quantityCandidates.push({
                  type:
                    "QUANTITY_TIER",
                  minQuantity,
                  unitPrice,
                  endsAt:
                    promotion?.ends_at ||
                    null,
                  promotionName:
                    promotion?.name ||
                    null,
                });
              }
            }
          );
        }

        return;
      }

      if (
        type ===
        "FIXED_PRICE"
      ) {
        const price =
          toNumber(
            promotion?.promotional_price
          );

        if (
          price !== null &&
          price > 0
        ) {
          fixedCandidates.push({
            type:
              "FIXED_PRICE",
            price,
            endsAt:
              promotion?.ends_at ||
              null,
            promotionName:
              promotion?.name ||
              null,
          });
        }

        return;
      }

      if (
        type ===
        "PERCENTAGE"
      ) {
        const percentage =
          getPercentageValue(
            promotion
          );

        if (
          percentage !== null &&
          basePrice !== null &&
          basePrice > 0
        ) {
          const price =
            Math.round(
              basePrice *
              (
                1 -
                percentage /
                  100
              )
            );

          percentageCandidates.push({
            type:
              "PERCENTAGE",
            percentage,
            price,
            endsAt:
              promotion?.ends_at ||
              null,
            promotionName:
              promotion?.name ||
              null,
          });
        }
      }
    }
  );

  /*
   * Se conserva la regla comercial existente:
   * QUANTITY_TIER tiene prioridad visual.
   */
  if (
    quantityCandidates.length >
    0
  ) {
    quantityCandidates.sort(
      (
        left,
        right
      ) => {
        if (
          left.minQuantity !==
          right.minQuantity
        ) {
          return (
            left.minQuantity -
            right.minQuantity
          );
        }

        return (
          left.unitPrice -
          right.unitPrice
        );
      }
    );

    const offer =
      quantityCandidates[0];

    return {
      ...offer,
      basePrice,
      score:
        basePrice &&
        basePrice > 0
          ? Math.max(
              0,
              (
                basePrice -
                offer.unitPrice
              ) /
                basePrice
            )
          : 0,
    };
  }

  if (
    fixedCandidates.length >
    0
  ) {
    fixedCandidates.sort(
      (
        left,
        right
      ) =>
        left.price -
        right.price
    );

    const offer =
      fixedCandidates[0];

    return {
      ...offer,
      basePrice,
      score:
        basePrice &&
        basePrice > 0
          ? Math.max(
              0,
              (
                basePrice -
                offer.price
              ) /
                basePrice
            )
          : 0,
    };
  }

  if (
    percentageCandidates.length >
    0
  ) {
    percentageCandidates.sort(
      (
        left,
        right
      ) =>
        right.percentage -
        left.percentage
    );

    const offer =
      percentageCandidates[0];

    return {
      ...offer,
      basePrice,
      score:
        offer.percentage /
        100,
    };
  }

  /*
   * Fallback importante:
   * promociones PRODUCT/COLLECTION pueden venir ya resueltas
   * por el backend mediante final_price, aunque active_promotions
   * no tenga un formato que esta UI conozca.
   */
  if (
    basePrice !== null &&
    basePrice > 0 &&
    finalPrice !== null &&
    finalPrice > 0 &&
    finalPrice <
      basePrice
  ) {
    return {
      type:
        promotions?.[0]
          ?.promotion_type ||
        "PROMOTION",
      price:
        finalPrice,
      basePrice,
      endsAt:
        getPromotionEndDate(
          promotions
        ),
      promotionName:
        promotions?.[0]
          ?.name ||
        null,
      score:
        (
          basePrice -
          finalPrice
        ) /
        basePrice,
    };
  }

  return null;
}

async function getProductsForOffers({
  pages = 1,
} = {}) {
  const requestedPages =
    Math.max(
      1,
      Math.min(
        Number(pages) || 1,
        4
      )
    );

  const responses =
    await Promise.all(
      Array.from({
        length:
          requestedPages,
      }).map(
        (
          _,
          index
        ) =>
          getPublicProducts({
            in_stock:
              true,
            limit:
              100,
            page:
              index + 1,
          })
      )
    );

  const byId =
    new Map();

  responses.forEach(
    (response) => {
      (
        response?.products ||
        []
      ).forEach(
        (product) => {
          const key =
            product?.id ||
            product?.slug;

          if (key) {
            byId.set(
              key,
              product
            );
          }
        }
      );
    }
  );

  return Array.from(
    byId.values()
  );
}

export async function getHomeOffers({
  maxItems = 12,
  pages = 1,
} = {}) {
  try {
    const products =
      await getProductsForOffers({
        pages,
      });

    return products
      .filter(
        (product) =>
          product
            ?.commercial_mode !==
          "PROJECT_ONLY"
      )
      .map(
        (product) => ({
          product,
          offer:
            getOfferDisplay(
              product
            ),
        })
      )
      .filter(
        (item) =>
          Boolean(
            item.offer
          )
      )
      .sort(
        (
          left,
          right
        ) =>
          (
            right.offer
              .score ||
            0
          ) -
          (
            left.offer
              .score ||
            0
          )
      )
      .slice(
        0,
        Math.max(
          1,
          Number(maxItems) ||
          12
        )
      );
  } catch (error) {
    console.error(
      "Error cargando ofertas:",
      error
    );

    return [];
  }
}

export default async function OffersSection({
  offers:
    providedOffers,
} = {}) {
  const offers =
    Array.isArray(
      providedOffers
    )
      ? providedOffers
      : await getHomeOffers({
          maxItems:
            12,
          pages:
            1,
        });

  if (
    offers.length ===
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
          "820px",
      }}
      className="bg-[#f7faf8] py-14 sm:py-16 lg:py-20"
    >
      <div className="site-container">
        <div className="mb-8 flex flex-col gap-5 md:flex-row md:items-end md:justify-between lg:mb-10">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] text-emerald-700">
                Ofertas Laminati
              </p>

              <span className="h-px w-10 bg-emerald-200" />
            </div>

            <h2 className="max-w-3xl text-[clamp(2.3rem,4vw,4.4rem)] font-medium leading-[0.95] tracking-[-0.055em] text-neutral-950">
              Oportunidades seleccionadas.
            </h2>

            <p className="mt-4 max-w-xl text-sm leading-6 text-neutral-600 sm:text-base">
              Láminas con precios especiales y promociones activas por tiempo limitado.
            </p>
          </div>

          <Link
            href="/ofertas"
            prefetch={false}
            className="group inline-flex w-fit items-center gap-3 border-b border-emerald-300 pb-1 text-sm font-medium text-emerald-800 transition hover:border-emerald-700 hover:text-emerald-950"
          >
            Ver todas las ofertas

            <span className="transition-transform duration-300 group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>

        <OffersCarousel
          items={offers}
        />
      </div>
    </section>
  );
}

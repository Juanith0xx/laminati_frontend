"use client";

import ProductCardActions from "@/components/products/ProductCardActions";

import Image from "next/image";
import {
  useMemo,
  useRef,
  useState,
} from "react";

import TrackedProductLink from "@/components/analytics/TrackedProductLink";

function toNumber(
  value
) {
  if (
    value === null ||
    value === undefined ||
    value === ""
  ) {
    return null;
  }

  const number =
    Number(value);

  return Number.isFinite(
    number
  )
    ? number
    : null;
}

function formatPrice(
  value
) {
  const number =
    toNumber(value);

  if (
    number === null
  ) {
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

function formatOfferDate(
  value
) {
  if (!value) {
    return null;
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return null;
  }

  return new Intl.DateTimeFormat(
    "es-CL",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  )
    .format(date)
    .replace(
      /\./g,
      ""
    );
}

function getStableProductImageUrl(
  image,
  variant = "card"
) {
  const imageId =
    String(
      image?.id ||
        ""
    ).trim();

  if (!imageId) {
    return null;
  }

  return (
    `/media/productos/${encodeURIComponent(imageId)}/` +
    `${encodeURIComponent(variant)}`
  );
}

function getImageUrl(
  product
) {
  return (
    getStableProductImageUrl(
      product?.primary_image,
      "thumbnail"
    ) ||
    getStableProductImageUrl(
      product?.images?.[0],
      "thumbnail"
    ) ||
    product?.primary_image?.card_url ||
    product?.primary_image_url ||
    product?.primary_image?.detail_url ||
    null
  );
}

function getProductCode(
  product
) {
  return (
    product?.internal_code ||
    product?.sku ||
    ""
  );
}

function getCollectionSlug(
  product
) {
  if (
    typeof product?.collection ===
    "object"
  ) {
    return (
      product?.collection_slug ||
      product?.collection?.slug ||
      ""
    );
  }

  return (
    product?.collection_slug ||
    product?.collection ||
    ""
  );
}

function getCollectionLabel(
  product
) {
  const collection =
    typeof product?.collection ===
    "object"
      ? product?.collection?.name
      : product?.collection;

  const designer =
    product?.designer ||
    product?.author ||
    "";

  return [
    collection ||
      product?.category ||
      "Laminati",
    designer,
  ]
    .filter(Boolean)
    .join(" | ");
}

function ArrowIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path
        d="M7 17 17 7M9 7h8v8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function OfferCard({
  product,
  offer,
}) {
  const imageUrl =
    getImageUrl(
      product
    );

  const validUntil =
    formatOfferDate(
      offer?.endsAt
    );

  const href =
    `/productos/${product.slug}`;

  const productCode =
    getProductCode(
      product
    );

  const collectionSlug =
    getCollectionSlug(
      product
    );

  const metadata = {
    source:
      "home_offer",
    product_name:
      product?.name ||
      null,
    product_slug:
      product?.slug ||
      null,
    brand:
      product?.brand ||
      product?.brand_name ||
      null,
    finish:
      product?.finish ||
      null,
    offer_type:
      offer?.type ||
      null,
  };

  return (
    <article className="group flex h-full flex-col">
      <TrackedProductLink
        href={href}
        productId={
          product?.id
        }
        productCode={
          productCode
        }
        collectionSlug={
          collectionSlug
        }
        metadata={
          metadata
        }
        className="
          relative
          block
          aspect-[4/4.45]
          w-full
          overflow-hidden
          rounded-[1.45rem]
          bg-[#f3f2ee]
          ring-1
          ring-emerald-200
          transition
          duration-300
          group-hover:-translate-y-1
          group-hover:ring-emerald-300
          group-hover:shadow-[0_18px_45px_var(--offer-glow,rgba(16,185,129,0.10))]
        "
      >
        {imageUrl ? (
          <Image
            src={
              imageUrl
            }
            alt={
              product?.primary_image_alt ||
              product?.name ||
              "Producto Laminati"
            }
            fill
            sizes="(max-width: 639px) 76vw, (max-width: 1023px) 44vw, 23vw"
            loading="lazy"
            fetchPriority="low"
            quality={60}
            unoptimized={!String(imageUrl).startsWith("/")}
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-600">
              Laminati
            </span>
          </div>
        )}

        <span className="absolute left-4 top-4 z-10 inline-flex min-h-8 items-center rounded-full border border-emerald-200 bg-emerald-50/95 px-3 text-[10px] font-semibold uppercase tracking-[0.08em] text-emerald-700 shadow-sm backdrop-blur">
          En oferta
        </span>

        <span className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-neutral-950 shadow-sm transition duration-300 group-hover:bg-emerald-700 group-hover:text-white">
          <ArrowIcon />
        </span>
      </TrackedProductLink>

      <div className="flex flex-1 flex-col px-0.5 pt-4">
        <p className="min-h-[1rem] truncate text-[9px] font-semibold uppercase tracking-[0.2em] text-neutral-600">
          {
            getCollectionLabel(
              product
            )
          }
        </p>

        <div className="mt-3">
          {productCode ? (
            <p className="text-sm font-semibold tracking-[-0.02em] text-neutral-950">
              {
                productCode
              }
            </p>
          ) : null}

          <TrackedProductLink
            href={href}
            productId={
              product?.id
            }
            productCode={
              productCode
            }
            collectionSlug={
              collectionSlug
            }
            metadata={
              metadata
            }
            className="mt-1 block"
          >
            <h3 className="line-clamp-2 min-h-[3rem] text-[1.15rem] font-semibold leading-[1.15] tracking-[-0.035em] text-neutral-950 transition group-hover:text-emerald-800">
              {product.name}
            </h3>
          </TrackedProductLink>

          {product?.finish ? (
            <p className="mt-1 text-sm text-neutral-600">
              acabado{" "}
              {
                product.finish
              }
            </p>
          ) : (
            <div className="mt-1 h-5" />
          )}
        </div>

        <div className="mt-5 border-t border-emerald-900/[0.10] pt-4">
          {offer.type ===
          "QUANTITY_TIER" ? (
            <div>
              {offer.basePrice !==
              null ? (
                <p className="text-xs text-neutral-600 line-through">
                  {
                    formatPrice(
                      offer.basePrice
                    )
                  }
                </p>
              ) : null}

              <p className="mt-1 text-base font-semibold tracking-[-0.025em] text-emerald-700">
                Desde{" "}
                {
                  offer.minQuantity
                }{" "}
                {
                  offer.minQuantity ===
                  1
                    ? "lámina"
                    : "láminas"
                }
              </p>

              <p className="mt-0.5 text-xl font-semibold tracking-[-0.035em] text-emerald-700">
                {
                  formatPrice(
                    offer.unitPrice
                  )
                }{" "}
                c/u
              </p>
            </div>
          ) : (
            <div>
              {offer.basePrice !==
              null ? (
                <p className="text-xs text-neutral-600 line-through">
                  {
                    formatPrice(
                      offer.basePrice
                    )
                  }
                </p>
              ) : null}

              <p className="mt-1 text-xl font-semibold tracking-[-0.035em] text-emerald-700">
                {
                  formatPrice(
                    offer.price
                  )
                }
              </p>
            </div>
          )}

          {validUntil ? (
            <p className="mt-1.5 text-[11px] font-medium text-neutral-600">
              Válido hasta{" "}
              {
                validUntil
              }
            </p>
          ) : null}

          <TrackedProductLink
            href={href}
            productId={
              product?.id
            }
            productCode={
              productCode
            }
            collectionSlug={
              collectionSlug
            }
            metadata={
              metadata
            }
            className="
              mt-4
              inline-flex
              min-h-10
              w-full
              items-center
              justify-center
              gap-2
              rounded-full
              border
              border-emerald-700
              bg-white
              px-4
              py-2
              text-xs
              font-semibold
              text-emerald-800
              transition
              duration-300
              hover:gap-3
              hover:bg-emerald-700
              hover:!text-white
            "
          >
            Ver oferta
            <span>
              →
            </span>
          </TrackedProductLink>
        </div>
      </div>
      {product?.slug && <ProductCardActions imageId={product.primary_image?.id} slug={product.slug} name={product.name || "Producto Laminati"} />}
    </article>
  );
}

export default function OffersCarousel({
  items = [],
}) {
  const trackRef =
    useRef(null);

  const [
    activePage,
    setActivePage,
  ] = useState(0);

  const totalPages =
    useMemo(
      () =>
        Math.max(
          1,
          Math.ceil(
            items.length /
              4
          )
        ),
      [
        items.length,
      ]
    );

  const scrollToPage =
    (
      page
    ) => {
      const track =
        trackRef.current;

      if (!track) {
        return;
      }

      const nextPage =
        Math.max(
          0,
          Math.min(
            page,
            totalPages -
              1
          )
        );

      track.scrollTo({
        left:
          track.clientWidth *
          nextPage,
        behavior:
          "smooth",
      });

      setActivePage(
        nextPage
      );
    };

  const handleScroll =
    () => {
      const track =
        trackRef.current;

      if (!track) {
        return;
      }

      const page =
        Math.round(
          track.scrollLeft /
            Math.max(
              track.clientWidth,
              1
            )
        );

      setActivePage(
        Math.max(
          0,
          Math.min(
            page,
            totalPages -
              1
          )
        )
      );
    };

  return (
    <div className="relative">
      <div
        ref={
          trackRef
        }
        onScroll={
          handleScroll
        }
        className="
          grid
          auto-cols-[78%]
          grid-flow-col
          gap-4
          overflow-x-auto
          scroll-smooth
          snap-x
          snap-mandatory
          pb-3
          sm:auto-cols-[46%]
          lg:auto-cols-[calc((100%-3rem)/4)]
          [scrollbar-width:none]
          [&::-webkit-scrollbar]:hidden
        "
      >
        {items.map(
          (
            item
          ) => (
            <div
              key={
                item.product.id
              }
              className="snap-start"
            >
              <OfferCard
                product={
                  item.product
                }
                offer={
                  item.offer
                }
              />
            </div>
          )
        )}
      </div>

      {items.length >
      4 ? (
        <>
          <button
            type="button"
            onClick={() =>
              scrollToPage(
                activePage -
                  1
              )
            }
            disabled={
              activePage ===
              0
            }
            aria-label="Ofertas anteriores"
            className="
              absolute
              left-0
              top-[34%]
              z-20
              hidden
              h-11
              w-11
              -translate-x-1/2
              items-center
              justify-center
              rounded-full
              border
              border-emerald-200
              bg-white
              text-lg
              text-emerald-800
              shadow-sm
              transition
              hover:bg-emerald-700
              hover:text-white
              disabled:pointer-events-none
              disabled:opacity-30
              lg:flex
            "
          >
            ←
          </button>

          <button
            type="button"
            onClick={() =>
              scrollToPage(
                activePage +
                  1
              )
            }
            disabled={
              activePage >=
              totalPages -
                1
            }
            aria-label="Ofertas siguientes"
            className="
              absolute
              right-0
              top-[34%]
              z-20
              hidden
              h-11
              w-11
              translate-x-1/2
              items-center
              justify-center
              rounded-full
              bg-emerald-700
              text-lg
              text-white
              shadow-sm
              transition
              hover:bg-emerald-800
              hover:scale-105
              disabled:pointer-events-none
              disabled:opacity-30
              lg:flex
            "
          >
            →
          </button>

          <div className="mt-5 flex items-center justify-center gap-2">
            {Array.from({
              length:
                totalPages,
            }).map(
              (
                _,
                index
              ) => (
                <button
                  key={
                    index
                  }
                  type="button"
                  onClick={() =>
                    scrollToPage(
                      index
                    )
                  }
                  aria-label={`Ir al grupo de ofertas ${
                    index +
                    1
                  }`}
                  aria-current={
                    activePage ===
                    index
                      ? "true"
                      : undefined
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700/70"
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activePage ===
                      index
                        ? "w-7 bg-emerald-700"
                        : "w-2 bg-emerald-900/30"
                    }`}
                  />
                </button>
              )
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

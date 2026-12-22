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
    product?.primary_image?.detail_url ||
    product?.primary_image_url ||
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

function getDisplayedPrice(
  product
) {
  const basePrice =
    toNumber(
      product?.base_price
    );

  const finalPrice =
    toNumber(
      product?.final_price
    );

  if (
    finalPrice !== null &&
    basePrice !== null &&
    finalPrice > 0 &&
    finalPrice <
      basePrice
  ) {
    return {
      price:
        finalPrice,
      basePrice,
      hasDiscount:
        true,
    };
  }

  return {
    price:
      basePrice,
    basePrice,
    hasDiscount:
      false,
  };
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

function FeaturedCard({
  product,
}) {
  const imageUrl =
    getImageUrl(
      product
    );

  const pricing =
    getDisplayedPrice(
      product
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
      "home_featured",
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
  };

  return (
    <article className="group flex h-full flex-col">
      <TrackedProductLink
        href={href}
        productId={product?.id}
        productCode={
          productCode
        }
        collectionSlug={
          collectionSlug
        }
        metadata={
          metadata
        }
        className="relative block aspect-[4/4.45] w-full overflow-hidden rounded-[1.45rem] bg-[#f3f2ee]"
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

        {pricing.hasDiscount ? (
          <span className="absolute left-4 top-4 z-10 rounded-full bg-white/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-900 backdrop-blur">
            Oferta
          </span>
        ) : null}

        <span className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 text-neutral-950 shadow-sm transition duration-300 group-hover:bg-black group-hover:text-white">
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
              {productCode}
            </p>
          ) : null}

          <TrackedProductLink
            href={href}
            productId={product?.id}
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
            <h3 className="line-clamp-2 min-h-[3rem] text-[1.15rem] font-semibold leading-[1.15] tracking-[-0.035em] text-neutral-950 transition group-hover:text-neutral-600">
              {product.name}
            </h3>
          </TrackedProductLink>

          {product?.finish ? (
            <p className="mt-1 text-sm text-neutral-600">
              acabado{" "}
              {product.finish}
            </p>
          ) : (
            <div className="mt-1 h-5" />
          )}
        </div>

        <div className="mt-5 border-t border-black/[0.08] pt-4">
          <div>
            {pricing.hasDiscount ? (
              <p className="text-xs text-neutral-600 line-through">
                {
                  formatPrice(
                    pricing.basePrice
                  )
                }
              </p>
            ) : null}

            {pricing.price !==
            null ? (
              <p className="mt-0.5 text-xl font-semibold tracking-[-0.035em] text-neutral-950">
                {
                  formatPrice(
                    pricing.price
                  )
                }
              </p>
            ) : null}
          </div>

          <TrackedProductLink
            href={href}
            productId={product?.id}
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
              bg-black
              px-4
              py-2
              text-xs
              font-semibold
              !text-white
              transition
              duration-300
              hover:gap-3
              hover:bg-neutral-800
            "
          >
            Ver producto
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

export default function FeaturedProductsCarousel({
  products = [],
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
            products.length /
              4
          )
        ),
      [
        products.length,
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
        {products.map(
          (
            product
          ) => (
            <div
              key={
                product.id
              }
              className="snap-start"
            >
              <FeaturedCard
                product={
                  product
                }
              />
            </div>
          )
        )}
      </div>

      {products.length >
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
            aria-label="Productos anteriores"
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
              border-black/10
              bg-white
              text-lg
              shadow-sm
              transition
              hover:bg-black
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
            aria-label="Productos siguientes"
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
              border
              border-black/10
              bg-black
              text-lg
              text-white
              shadow-sm
              transition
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
                  aria-label={`Ir al grupo ${
                    index +
                    1
                  }`}
                  aria-current={
                    activePage ===
                    index
                      ? "true"
                      : undefined
                  }
                  className="flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black/60"
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activePage ===
                      index
                        ? "w-7 bg-black"
                        : "w-2 bg-black/25"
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

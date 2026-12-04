"use client";

import Image from "next/image";
import Link from "next/link";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

const MAX_HOME_COLLECTIONS = 5;

function getCollectionHref(collection) {
  const slug = String(
    collection?.slug || ""
  ).trim();

  return slug
    ? `/productos?collection=${encodeURIComponent(slug)}`
    : "/colecciones";
}

function getCollectionName(collection) {
  return String(
    collection?.name ||
    collection?.title ||
    "Colección Laminati"
  ).trim();
}

function getCollectionMeta(collection) {
  const designer =
    String(
      collection?.designer ||
      collection?.author ||
      collection?.created_by_name ||
      ""
    ).trim();

  if (designer) {
    return designer;
  }

  if (
    Number(
      collection?.product_count ||
      0
    ) > 0
  ) {
    return `${collection.product_count} productos`;
  }

  return (
    collection?.brand ||
    "Abet Laminati"
  );
}

function ArrowIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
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

function CollectionCard({
  collection,
  className = "",
  priority = false,
  large = false,
}) {
  if (!collection) {
    return null;
  }

  const image =
    collection?.visual_background ||
    null;

  const name =
    getCollectionName(
      collection
    );

  const meta =
    getCollectionMeta(
      collection
    );

  return (
    <article
      className={`group relative min-w-0 overflow-hidden rounded-[1.6rem] bg-neutral-900 ${className}`}
    >
      <Link
        href={
          getCollectionHref(
            collection
          )
        }
        prefetch={false}
        aria-label={`Ver colección ${name}`}
        className="absolute inset-0 z-10"
      />

      {image ? (
        <Image
          src={image}
          alt=""
          fill
          sizes={
            large
              ? "(max-width: 639px) calc(100vw - 2rem), (max-width: 1023px) 100vw, 42vw"
              : "(max-width: 639px) 50vw, (max-width: 1023px) 50vw, 28vw"
          }
          priority={
            priority
          }
          loading={
            priority
              ? "eager"
              : "lazy"
          }
          unoptimized
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-700 to-neutral-950" />
      )}

      <div
        className="
          absolute
          inset-0
          bg-gradient-to-t
          from-black/75
          via-black/[0.16]
          to-transparent
        "
        aria-hidden="true"
      />

      <div className="absolute right-4 top-4 z-20">
        <span
          className="
            flex
            h-10
            w-10
            items-center
            justify-center
            rounded-full
            bg-white/95
            text-neutral-950
            shadow-sm
            transition-all
            duration-300
            group-hover:bg-black
            group-hover:text-white
          "
        >
          <ArrowIcon />
        </span>
      </div>

      <div
        className={`
          absolute
          inset-x-0
          bottom-0
          z-[5]
          ${large
            ? "p-6 sm:p-7 lg:p-8"
            : "p-5 sm:p-6"}
        `}
      >
        <p
          className={`
            font-semibold
            leading-[0.98]
            tracking-[-0.045em]
            text-white
            ${large
              ? "text-[2rem] sm:text-[2.4rem] lg:text-[3.2rem]"
              : "text-[1.35rem] sm:text-[1.55rem] lg:text-[1.8rem]"}
          `}
        >
          {name}
        </p>

        <p
          className={`
            mt-2
            font-medium
            text-white/80
            ${large
              ? "text-sm sm:text-base"
              : "text-xs sm:text-sm"}
          `}
        >
          {meta}
        </p>
      </div>
    </article>
  );
}

export default function CollectionsCarousel({
  collections = [],
}) {
  const normalizedCollections =
    Array.isArray(
      collections
    )
      ? collections
      : [];

  const featured =
    normalizedCollections[0] ||
    null;

  const rotatingCollections =
    useMemo(
      () =>
        normalizedCollections.slice(
          1
        ),
      [
        normalizedCollections,
      ]
    );

  const [
    offset,
    setOffset,
  ] = useState(0);

  const [
    paused,
    setPaused,
  ] = useState(false);

  const [
    reducedMotion,
    setReducedMotion,
  ] = useState(false);

  useEffect(() => {
    if (
      typeof window ===
      "undefined"
    ) {
      return undefined;
    }

    const media =
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      );

    const sync =
      () => {
        setReducedMotion(
          media.matches
        );
      };

    sync();

    media.addEventListener?.(
      "change",
      sync
    );

    return () => {
      media.removeEventListener?.(
        "change",
        sync
      );
    };
  }, []);

  useEffect(() => {
    if (
      paused ||
      reducedMotion ||
      rotatingCollections.length <= 4
    ) {
      return undefined;
    }

    const timer =
      window.setInterval(
        () => {
          setOffset(
            (current) =>
              (
                current +
                4
              ) %
              rotatingCollections.length
          );
        },
        5000
      );

    return () => {
      window.clearInterval(
        timer
      );
    };
  }, [
    paused,
    reducedMotion,
    rotatingCollections.length,
  ]);

  useEffect(() => {
    if (
      offset >=
      rotatingCollections.length
    ) {
      setOffset(0);
    }
  }, [
    offset,
    rotatingCollections.length,
  ]);

  const visibleSmallCollections =
    useMemo(
      () => {
        if (
          rotatingCollections.length ===
          0
        ) {
          return [];
        }

        return Array.from(
          {
            length:
              Math.min(
                4,
                rotatingCollections.length
              ),
          },
          (
            _,
            index
          ) =>
            rotatingCollections[
              (
                offset +
                index
              ) %
              rotatingCollections.length
            ]
        );
      },
      [
        offset,
        rotatingCollections,
      ]
    );

  if (!featured) {
    return null;
  }

  return (
    <div
      className="
        grid
        grid-cols-2
        gap-3
        sm:gap-4
        lg:grid-cols-4
        lg:grid-rows-2
        lg:gap-4
      "
      aria-label="Colecciones destacadas"
      onMouseEnter={() =>
        setPaused(true)
      }
      onMouseLeave={() =>
        setPaused(false)
      }
      onFocusCapture={() =>
        setPaused(true)
      }
      onBlurCapture={() =>
        setPaused(false)
      }
      onTouchStart={() =>
        setPaused(true)
      }
      onTouchEnd={() =>
        setPaused(false)
      }
    >
      <CollectionCard
        collection={featured}
        priority
        large
        className="
          col-span-2
          min-h-[420px]
          sm:min-h-[520px]
          lg:col-span-2
          lg:row-span-2
          lg:min-h-[680px]
        "
      />

      {visibleSmallCollections.map(
        (
          collection,
          index
        ) => (
          <div
            key={`${collection?.id || collection?.slug || index}-${offset}-${index}`}
            className="
              min-h-[260px]
              animate-[fadeCollection_.38s_ease-out]
              sm:min-h-[320px]
              lg:min-h-0
            "
          >
            <CollectionCard
              collection={
                collection
              }
              className="h-full min-h-[260px] sm:min-h-[320px] lg:min-h-0"
            />
          </div>
        )
      )}

      <style jsx>{`
        @keyframes fadeCollection {
          from {
            opacity: 0;
            transform: translateY(6px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          div {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}

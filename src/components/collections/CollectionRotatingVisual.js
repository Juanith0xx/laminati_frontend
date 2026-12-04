"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const ROTATION_MS =
  5000;

const FADE_MS =
  650;

export default function CollectionRotatingVisual({
  images = [],
  alt = "",
  eager = false,
  highPriority = false,
}) {
  const safeImages =
    useMemo(
      () =>
        Array.from(
          new Set(
            (
              Array.isArray(
                images
              )
                ? images
                : []
            )
              .map(
                (
                  image
                ) =>
                  String(
                    image ||
                      ""
                  ).trim()
              )
              .filter(
                Boolean
              )
          )
        ).slice(
          0,
          4
        ),
      [
        images,
      ]
    );

  const [
    activeIndex,
    setActiveIndex,
  ] = useState(0);

  const [
    previousIndex,
    setPreviousIndex,
  ] = useState(null);

  const [
    paused,
    setPaused,
  ] = useState(false);

  const [
    reducedMotion,
    setReducedMotion,
  ] = useState(false);

  const clearPreviousRef =
    useRef(null);

  useEffect(() => {
    setActiveIndex(0);
    setPreviousIndex(
      null
    );
  }, [
    safeImages.length,
  ]);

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
      safeImages.length <=
        1
    ) {
      return undefined;
    }

    const timer =
      window.setInterval(
        () => {
          setActiveIndex(
            (
              current
            ) => {
              const next =
                (
                  current +
                  1
                ) %
                safeImages.length;

              setPreviousIndex(
                current
              );

              if (
                clearPreviousRef.current
              ) {
                window.clearTimeout(
                  clearPreviousRef.current
                );
              }

              clearPreviousRef.current =
                window.setTimeout(
                  () => {
                    setPreviousIndex(
                      null
                    );
                  },
                  FADE_MS +
                    80
                );

              return next;
            }
          );
        },
        ROTATION_MS
      );

    return () => {
      window.clearInterval(
        timer
      );
    };
  }, [
    paused,
    reducedMotion,
    safeImages.length,
  ]);

  useEffect(
    () => () => {
      if (
        clearPreviousRef.current
      ) {
        window.clearTimeout(
          clearPreviousRef.current
        );
      }
    },
    []
  );

  if (
    safeImages.length ===
    0
  ) {
    return null;
  }

  const activeImage =
    safeImages[
      activeIndex
    ] ||
    safeImages[0];

  const previousImage =
    previousIndex !==
      null &&
    previousIndex !==
      activeIndex
      ? safeImages[
          previousIndex
        ]
      : null;

  return (
    <div
      className="absolute inset-0"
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
    >
      {previousImage ? (
        <img
          src={
            previousImage
          }
          alt=""
          aria-hidden="true"
          decoding="async"
          className="
            absolute
            inset-0
            h-full
            w-full
            object-cover
            opacity-0
            transition-[opacity,transform]
            duration-700
            ease-out
            group-hover:scale-[1.025]
          "
        />
      ) : null}

      <img
        key={
          activeImage
        }
        src={
          activeImage
        }
        alt={
          alt
        }
        loading={
          eager
            ? "eager"
            : "lazy"
        }
        fetchPriority={
          highPriority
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
          opacity-100
          transition-[opacity,transform]
          duration-700
          ease-out
          group-hover:scale-[1.025]
        "
      />

      {safeImages.length >
      1 ? (
        <div
          className="
            pointer-events-none
            absolute
            bottom-4
            left-4
            z-[2]
            flex
            items-center
            gap-1.5
          "
          aria-hidden="true"
        >
          {safeImages.map(
            (
              _,
              index
            ) => (
              <span
                key={
                  index
                }
                className={`h-1.5 rounded-full bg-white shadow-sm transition-all duration-300 ${
                  index ===
                  activeIndex
                    ? "w-5 opacity-100"
                    : "w-1.5 opacity-55"
                }`}
              />
            )
          )}
        </div>
      ) : null}
    </div>
  );
}

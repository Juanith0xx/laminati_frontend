"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  usePathname,
} from "next/navigation";

import {
  trackEvent,
} from "@/services/analytics.service";

const SHOW_AFTER_MS =
  Math.max(
    Number(
      process.env
        .NEXT_PUBLIC_FEEDBACK_DELAY_MS
    ) || 45 * 1000,
    1000
  );

const ANSWERED_STORAGE_KEY =
  "laminati_site_feedback_answered_at";

const DISMISSED_SESSION_KEY =
  "laminati_site_feedback_dismissed";

const THIRTY_DAYS_MS =
  30 * 24 * 60 * 60 * 1000;

const EXCLUDED_PREFIXES = [
  "/admin",
  "/login",
  "/registro",
  "/mi-cuenta",
  "/checkout",
  "/carrito",
];

const RATINGS = [
  {
    value: 1,
    emoji: "😞",
    label: "Mala",
  },
  {
    value: 2,
    emoji: "😐",
    label: "Regular",
  },
  {
    value: 3,
    emoji: "🙂",
    label: "Buena",
  },
  {
    value: 4,
    emoji: "😍",
    label: "Excelente",
  },
];

function shouldExcludePath(
  pathname
) {
  return EXCLUDED_PREFIXES.some(
    (prefix) =>
      pathname === prefix ||
      pathname.startsWith(
        `${prefix}/`
      )
  );
}

function wasAnsweredRecently() {
  if (
    typeof window ===
    "undefined"
  ) {
    return true;
  }

  try {
    const value =
      window.localStorage.getItem(
        ANSWERED_STORAGE_KEY
      );

    if (!value) {
      return false;
    }

    const timestamp =
      Number(value);

    if (
      !Number.isFinite(
        timestamp
      )
    ) {
      return false;
    }

    return (
      Date.now() -
        timestamp <
      THIRTY_DAYS_MS
    );
  } catch {
    return false;
  }
}

function wasDismissedThisSession() {
  if (
    typeof window ===
    "undefined"
  ) {
    return true;
  }

  try {
    return (
      window.sessionStorage.getItem(
        DISMISSED_SESSION_KEY
      ) === "1"
    );
  } catch {
    return false;
  }
}

function rememberAnswered() {
  try {
    window.localStorage.setItem(
      ANSWERED_STORAGE_KEY,
      String(
        Date.now()
      )
    );
  } catch {
    // No debe afectar la navegación.
  }
}

function rememberDismissed() {
  try {
    window.sessionStorage.setItem(
      DISMISSED_SESSION_KEY,
      "1"
    );
  } catch {
    // No debe afectar la navegación.
  }
}

export default function SiteFeedback() {
  const pathname =
    usePathname();

  const [
    open,
    setOpen,
  ] = useState(false);

  const [
    rating,
    setRating,
  ] = useState(null);

  const [
    comment,
    setComment,
  ] = useState("");

  const [
    sending,
    setSending,
  ] = useState(false);

  const [
    sent,
    setSent,
  ] = useState(false);

  const excluded =
    useMemo(
      () =>
        shouldExcludePath(
          pathname
        ),
      [pathname]
    );

  useEffect(() => {
    if (
      excluded ||
      wasAnsweredRecently() ||
      wasDismissedThisSession()
    ) {
      setOpen(false);
      return;
    }

    let visibleElapsed =
      0;

    let startedAt =
      document.visibilityState ===
      "visible"
        ? Date.now()
        : null;

    const check =
      window.setInterval(
        () => {
          if (
            document.visibilityState !==
            "visible"
          ) {
            return;
          }

          const currentElapsed =
            visibleElapsed +
            (startedAt
              ? Date.now() -
                startedAt
              : 0);

          if (
            currentElapsed >=
            SHOW_AFTER_MS
          ) {
            setOpen(true);

            window.clearInterval(
              check
            );
          }
        },
        1000
      );

    const handleVisibility =
      () => {
        if (
          document.visibilityState ===
          "hidden"
        ) {
          if (startedAt) {
            visibleElapsed +=
              Date.now() -
              startedAt;

            startedAt =
              null;
          }
        } else {
          startedAt =
            Date.now();
        }
      };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    return () => {
      window.clearInterval(
        check
      );

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [
    excluded,
  ]);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const handleKeyDown =
      (event) => {
        if (
          event.key ===
          "Escape"
        ) {
          rememberDismissed();
          setOpen(false);
        }
      };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () =>
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
  }, [
    open,
  ]);

  const close =
    () => {
      rememberDismissed();
      setOpen(false);
    };

  const submit =
    async () => {
      if (
        !rating ||
        sending
      ) {
        return;
      }

      setSending(true);

      const selected =
        RATINGS.find(
          (item) =>
            item.value ===
            rating
        );

      const ok =
        await trackEvent(
          "FEEDBACK",
          {
            page_path:
              `${window.location.pathname}${window.location.search}`,
            metadata: {
              rating,
              rating_label:
                selected?.label ||
                null,
              comment:
                comment
                  .trim()
                  .slice(
                    0,
                    1000
                  ) ||
                null,
              source:
                "site_feedback_popup",
            },
          }
        );

      setSending(false);

      if (!ok) {
        return;
      }

      rememberAnswered();
      setSent(true);

      window.setTimeout(
        () => {
          setOpen(false);
        },
        1300
      );
    };

  if (
    excluded ||
    !open
  ) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[140] flex items-end justify-center bg-black/35 px-3 pb-[calc(96px+env(safe-area-inset-bottom))] pt-6 backdrop-blur-[3px] sm:items-center sm:p-6"
      role="presentation"
      onMouseDown={
        (event) => {
          if (
            event.target ===
            event.currentTarget
          ) {
            close();
          }
        }
      }
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="site-feedback-title"
        className="relative w-full max-w-[520px] overflow-hidden rounded-[30px] border border-black/[0.06] bg-white shadow-[0_24px_90px_rgba(0,0,0,0.22)]"
      >
        <button
          type="button"
          onClick={close}
          aria-label="Cerrar encuesta"
          className="absolute right-5 top-5 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.07] bg-white text-2xl font-light leading-none text-neutral-700 transition hover:bg-neutral-100"
        >
          ×
        </button>

        {sent ? (
          <div className="px-7 py-14 text-center sm:px-10">
            <div className="text-5xl">
              ✓
            </div>

            <h2 className="mt-5 text-2xl font-semibold tracking-[-0.035em] text-neutral-950">
              Gracias por tu opinión
            </h2>

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-neutral-500">
              Nos ayuda a seguir mejorando la experiencia de Laminati.
            </p>
          </div>
        ) : (
          <>
            <div className="px-6 pb-7 pt-8 sm:px-9 sm:pb-9 sm:pt-10">
              <div className="pr-12">
                <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-neutral-400">
                  Experiencia Laminati
                </p>

                <h2
                  id="site-feedback-title"
                  className="mt-3 text-[26px] font-semibold leading-[1.08] tracking-[-0.045em] text-neutral-950 sm:text-[30px]"
                >
                  ¿Cómo fue tu experiencia en Laminati?
                </h2>

                <p className="mt-3 text-sm leading-6 text-neutral-500">
                  Tu opinión nos ayuda a seguir mejorando.
                </p>
              </div>

              <div className="mt-7 grid grid-cols-4 gap-2 sm:gap-3">
                {RATINGS.map(
                  (item) => {
                    const active =
                      rating ===
                      item.value;

                    return (
                      <button
                        key={
                          item.value
                        }
                        type="button"
                        onClick={() =>
                          setRating(
                            item.value
                          )
                        }
                        aria-pressed={
                          active
                        }
                        className={`group flex min-w-0 flex-col items-center rounded-[22px] border px-1 py-3 transition ${
                          active
                            ? "border-black bg-black text-white shadow-lg"
                            : "border-black/[0.07] bg-[#f8f8f6] text-neutral-800 hover:border-black/20 hover:bg-white"
                        }`}
                      >
                        <span
                          className={`text-[34px] transition-transform sm:text-[40px] ${
                            active
                              ? "scale-110"
                              : "group-hover:scale-105"
                          }`}
                        >
                          {
                            item.emoji
                          }
                        </span>

                        <span
                          className={`mt-2 truncate text-[10px] font-semibold sm:text-xs ${
                            active
                              ? "text-white"
                              : "text-neutral-700"
                          }`}
                        >
                          {
                            item.label
                          }
                        </span>
                      </button>
                    );
                  }
                )}
              </div>

              {rating ? (
                <div className="mt-6">
                  <label
                    htmlFor="site-feedback-comment"
                    className="text-xs font-medium text-neutral-700"
                  >
                    ¿Quieres contarnos algo más?{" "}
                    <span className="font-normal text-neutral-400">
                      (opcional)
                    </span>
                  </label>

                  <textarea
                    id="site-feedback-comment"
                    value={comment}
                    onChange={(event) =>
                      setComment(
                        event.target.value.slice(
                          0,
                          1000
                        )
                      )
                    }
                    rows={3}
                    placeholder="Escribe tu comentario…"
                    className="mt-2 w-full resize-none rounded-[20px] border border-black/[0.08] bg-[#f8f8f6] px-4 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-black/25 focus:bg-white"
                  />

                  <div className="mt-1 text-right text-[10px] text-neutral-400">
                    {
                      comment.length
                    }
                    /1000
                  </div>
                </div>
              ) : null}

              <button
                type="button"
                disabled={
                  !rating ||
                  sending
                }
                onClick={submit}
                className="mt-6 flex h-12 w-full items-center justify-between rounded-full bg-black px-5 text-sm font-semibold text-white transition enabled:hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
              >
                <span>
                  {sending
                    ? "Enviando…"
                    : "Enviar opinión"}
                </span>

                <span>
                  →
                </span>
              </button>

              <button
                type="button"
                onClick={close}
                className="mx-auto mt-4 block text-xs font-medium text-neutral-400 transition hover:text-neutral-700"
              >
                Ahora no
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

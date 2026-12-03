"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  getAdminAnalyticsFeedback,
} from "@/services/adminAnalytics.service";

const RATING_META = {
  1: {
    emoji: "😞",
    label: "Mala",
  },
  2: {
    emoji: "😐",
    label: "Regular",
  },
  3: {
    emoji: "🙂",
    label: "Buena",
  },
  4: {
    emoji: "😍",
    label: "Excelente",
  },
};

export default function FeedbackAnalyticsCard({
  days = 30,
}) {
  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    payload,
    setPayload,
  ] = useState(null);

  useEffect(() => {
    const controller =
      new AbortController();

    setLoading(true);

    getAdminAnalyticsFeedback(
      days,
      controller.signal
    )
      .then((response) => {
        setPayload(
          response?.data ??
            response ??
            null
        );
      })
      .catch(() => {
        setPayload(null);
      })
      .finally(() => {
        if (
          !controller
            .signal
            .aborted
        ) {
          setLoading(false);
        }
      });

    return () =>
      controller.abort();
  }, [
    days,
  ]);

  if (loading) {
    return (
      <section className="rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-[0_2px_5px_rgba(0,0,0,0.03)]">
        <p className="text-xs text-neutral-400">
          Cargando experiencia del sitio…
        </p>
      </section>
    );
  }

  const summary =
    payload?.summary || {};

  const distribution =
    Array.isArray(
      payload?.distribution
    )
      ? payload.distribution
      : [];

  const comments =
    Array.isArray(
      payload?.comments
    )
      ? payload.comments
      : [];

  const total =
    Number(
      summary.total
    ) || 0;

  const average =
    Number(
      summary.average_rating
    ) || 0;

  return (
    <section className="overflow-hidden rounded-[28px] border border-black/[0.06] bg-white shadow-[0_2px_5px_rgba(0,0,0,0.03)]">
      <div className="border-b border-black/[0.05] px-6 py-6 sm:px-8">
        <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
          Opinión de usuarios
        </p>

        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[20px] font-semibold tracking-[-0.035em] text-neutral-950">
              Experiencia del sitio
            </h2>

            <p className="mt-1.5 text-xs leading-5 text-neutral-400">
              Valoraciones recibidas desde el popup público.
            </p>
          </div>

          <div className="flex items-baseline gap-2">
            <strong className="text-3xl font-semibold tracking-[-0.05em] text-neutral-950">
              {average
                ? average.toLocaleString(
                    "es-CL",
                    {
                      maximumFractionDigits: 2,
                    }
                  )
                : "—"}
            </strong>

            <span className="text-xs text-neutral-400">
              / 4 · {total} respuestas
            </span>
          </div>
        </div>
      </div>

      {!total ? (
        <div className="px-6 py-12 text-center text-xs text-neutral-400 sm:px-8">
          Todavía no hay opiniones para este período.
        </div>
      ) : (
        <div className="grid gap-8 px-6 py-7 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Distribución
            </p>

            <div className="mt-4 space-y-4">
              {[4, 3, 2, 1].map(
                (rating) => {
                  const row =
                    distribution.find(
                      (item) =>
                        Number(
                          item.rating
                        ) ===
                        rating
                    );

                  const count =
                    Number(
                      row?.count
                    ) || 0;

                  const percent =
                    total > 0
                      ? (count /
                          total) *
                        100
                      : 0;

                  const meta =
                    RATING_META[
                      rating
                    ];

                  return (
                    <div
                      key={
                        rating
                      }
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-3">
                        <span className="text-xs font-medium text-neutral-700">
                          {meta.emoji}{" "}
                          {meta.label}
                        </span>

                        <span className="text-[11px] font-semibold text-neutral-900">
                          {
                            count
                          }{" "}
                          ·{" "}
                          {Math.round(
                            percent
                          )}
                          %
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
                        <div
                          className="h-full rounded-full bg-black"
                          style={{
                            width: `${percent}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>

          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Últimos comentarios
            </p>

            <div className="mt-4 max-h-[340px] space-y-2 overflow-y-auto pr-1">
              {comments.length ? (
                comments.map(
                  (item) => {
                    const rating =
                      Number(
                        item.rating
                      );

                    const meta =
                      RATING_META[
                        rating
                      ] || {};

                    return (
                      <article
                        key={
                          item.id
                        }
                        className="rounded-2xl bg-[#f7f6f4] px-4 py-3"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <p className="text-sm font-medium text-neutral-900">
                            {
                              meta.emoji
                            }{" "}
                            {
                              meta.label
                            }
                          </p>

                          <span className="shrink-0 text-[9px] text-neutral-400">
                            {new Date(
                              item.created_at
                            ).toLocaleDateString(
                              "es-CL"
                            )}
                          </span>
                        </div>

                        <p className="mt-2 text-xs leading-5 text-neutral-600">
                          {
                            item.comment
                          }
                        </p>

                        <p className="mt-2 truncate text-[9px] text-neutral-400">
                          {
                            item.page_path ||
                            "/"
                          }
                        </p>
                      </article>
                    );
                  }
                )
              ) : (
                <p className="rounded-2xl bg-[#f7f6f4] px-4 py-8 text-center text-xs text-neutral-400">
                  Hay valoraciones, pero aún sin comentarios escritos.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

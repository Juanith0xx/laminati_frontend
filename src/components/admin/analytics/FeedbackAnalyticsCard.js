"use client";

import {
  useEffect,
  useMemo,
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

const DEVICE_LABELS = {
  mobile: "Mobile",
  tablet: "Tablet",
  desktop: "Desktop",
};

const formatDate = (
  value,
  options = {}
) => {
  if (!value) {
    return "—";
  }

  let dateValue = value;

  if (
    typeof value === "string" &&
    /^\\d{4}-\\d{2}-\\d{2}$/.test(value)
  ) {
    dateValue = `${value}T12:00:00-03:00`;
  }

  const date =
    value instanceof Date
      ? value
      : new Date(dateValue);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "—";
  }

  return new Intl.DateTimeFormat(
    "es-CL",
    {
      timeZone:
        "America/Santiago",
      ...options,
    }
  ).format(date);
};

const periodLabel = (
  days
) => {
  if (
    Number(days) === 1
  ) {
    return "Hoy";
  }

  return `Últimos ${days} días`;
};

const emptyMessage = (
  days
) => {
  if (
    Number(days) === 1
  ) {
    return "Aún no se han recibido opiniones hoy.";
  }

  return `No se registraron opiniones en los últimos ${days} días.`;
};

function TrendChart({
  data = [],
}) {
  const values =
    data.map((item) =>
      Number(
        item.total
      ) || 0
    );

  const max =
    Math.max(
      ...values,
      1
    );

  const width = 420;
  const height = 112;
  const padding = 8;

  const points =
    values.map(
      (
        value,
        index
      ) => {
        const x =
          values.length <= 1
            ? width / 2
            : padding +
              (index /
                (values.length -
                  1)) *
                (width -
                  padding *
                    2);

        const y =
          height -
          padding -
          (value /
            max) *
            (height -
              padding *
                2);

        return {
          x,
          y,
          value,
        };
      }
    );

  const polyline =
    points
      .map(
        (point) =>
          `${point.x},${point.y}`
      )
      .join(" ");

  return (
    <div className="mt-5">
      <div className="h-[112px] w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-full w-full overflow-visible"
          preserveAspectRatio="none"
          aria-label="Tendencia de respuestas"
          role="img"
        >
          <line
            x1="0"
            y1={height - 8}
            x2={width}
            y2={height - 8}
            stroke="rgba(0,0,0,0.07)"
            strokeWidth="1"
          />

          {points.length > 1 ? (
            <polyline
              points={
                polyline
              }
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-neutral-950"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}

          {points.map(
            (
              point,
              index
            ) => (
              <circle
                key={
                  `${point.x}-${index}`
                }
                cx={
                  point.x
                }
                cy={
                  point.y
                }
                r="4"
                fill="currentColor"
                className="text-neutral-950"
                vectorEffect="non-scaling-stroke"
              />
            )
          )}
        </svg>
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] text-neutral-400">
        <span>
          {data[0]?.date
            ? formatDate(
                data[0].date,
                {
                  day: "2-digit",
                  month: "short",
                }
              )
            : "—"}
        </span>

        <span>
          {data[
            data.length - 1
          ]?.date
            ? formatDate(
                data[
                  data.length -
                    1
                ].date,
                {
                  day: "2-digit",
                  month: "short",
                }
              )
            : "—"}
        </span>
      </div>
    </div>
  );
}

function ContextPill({
  children,
}) {
  if (!children) {
    return null;
  }

  return (
    <span className="inline-flex min-h-7 items-center rounded-full border border-black/[0.06] bg-white px-2.5 text-[10px] font-medium text-neutral-600">
      {children}
    </span>
  );
}

export default function FeedbackAnalyticsCard({
  days = 30,
}) {
  const [
    loading,
    setLoading,
  ] = useState(true);

  const [
    error,
    setError,
  ] = useState(false);

  const [
    payload,
    setPayload,
  ] = useState(null);

  useEffect(() => {
    const controller =
      new AbortController();

    setLoading(true);
    setError(false);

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
      .catch((requestError) => {
        if (
          requestError?.name !==
          "AbortError"
        ) {
          setError(true);
          setPayload(null);
        }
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

  const trend =
    Array.isArray(
      payload?.trend
    )
      ? payload.trend
      : [];

  const latestFeedback =
    payload?.latest_feedback ||
    null;

  const total =
    Number(
      summary.total
    ) || 0;

  const previousTotal =
    Number(
      summary.previous_total
    ) || 0;

  const responseDelta =
    Number(
      summary.response_delta
    ) || 0;

  const average =
    Number(
      summary.average_rating
    ) || 0;

  const comparisonText =
    useMemo(() => {
      if (
        responseDelta === 0
      ) {
        return "Sin cambio vs. período anterior";
      }

      if (
        responseDelta > 0
      ) {
        return `+${responseDelta} respuesta${
          responseDelta === 1
            ? ""
            : "s"
        } vs. período anterior`;
      }

      return `${responseDelta} respuesta${
        Math.abs(
          responseDelta
        ) === 1
          ? ""
          : "s"
      } vs. período anterior`;
    }, [
      responseDelta,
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

  if (error) {
    return (
      <section className="rounded-[28px] border border-black/[0.06] bg-white p-7 shadow-[0_2px_5px_rgba(0,0,0,0.03)]">
        <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
          Opinión de usuarios
        </p>

        <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.035em] text-neutral-950">
          Experiencia del sitio
        </h2>

        <p className="mt-3 text-xs leading-5 text-neutral-500">
          No fue posible cargar las opiniones en este momento.
        </p>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-[28px] border border-black/[0.06] bg-white shadow-[0_2px_5px_rgba(0,0,0,0.03)]">
      <div className="border-b border-black/[0.05] px-5 py-6 sm:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
              Opinión de usuarios
            </p>

            <h2 className="mt-2 text-[20px] font-semibold tracking-[-0.035em] text-neutral-950 sm:text-[22px]">
              Experiencia del sitio
            </h2>

            <p className="mt-1.5 text-xs leading-5 text-neutral-500">
              Valoraciones recibidas desde el popup público · {periodLabel(days)}.
            </p>
          </div>

          <div className="flex items-end gap-2">
            <strong className="text-4xl font-semibold tracking-[-0.055em] text-neutral-950">
              {average
                ? average.toLocaleString(
                    "es-CL",
                    {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 2,
                    }
                  )
                : "—"}
            </strong>

            <span className="pb-1 text-xs text-neutral-400">
              / 4
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 py-6 sm:px-8 sm:py-7">
        <div className="grid gap-3 sm:grid-cols-3">
          <article className="rounded-[22px] border border-black/[0.05] bg-[#f7f6f4] p-4 sm:p-5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Respuestas
            </p>

            <p className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-neutral-950">
              {total}
            </p>

            <p className="mt-1 text-[11px] text-neutral-500">
              {periodLabel(
                days
              )}
            </p>
          </article>

          <article className="rounded-[22px] border border-black/[0.05] bg-[#f7f6f4] p-4 sm:p-5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Período anterior
            </p>

            <p className="mt-3 text-3xl font-semibold tracking-[-0.05em] text-neutral-950">
              {previousTotal}
            </p>

            <p className="mt-1 text-[11px] text-neutral-500">
              Mismo intervalo anterior
            </p>
          </article>

          <article className="rounded-[22px] border border-black/[0.05] bg-[#f7f6f4] p-4 sm:p-5">
            <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
              Variación
            </p>

            <p className="mt-3 text-lg font-semibold tracking-[-0.025em] text-neutral-950">
              {responseDelta > 0
                ? `+${responseDelta}`
                : responseDelta}
            </p>

            <p className="mt-1 text-[11px] leading-4 text-neutral-500">
              {comparisonText}
            </p>
          </article>
        </div>

        {!total ? (
          <div className="mt-6 rounded-[24px] border border-dashed border-black/[0.09] bg-[#fbfaf8] px-5 py-8 text-center">
            <p className="text-sm font-medium text-neutral-800">
              {emptyMessage(
                days
              )}
            </p>

            {latestFeedback ? (
              <p className="mt-2 text-xs leading-5 text-neutral-500">
                Última opinión:{" "}
                <strong className="font-semibold text-neutral-700">
                  {
                    RATING_META[
                      Number(
                        latestFeedback.rating
                      )
                    ]?.label ||
                    `${latestFeedback.rating}/4`
                  }
                </strong>{" "}
                ·{" "}
                {formatDate(
                  latestFeedback.created_at,
                  {
                    day: "2-digit",
                    month: "long",
                  }
                )}
              </p>
            ) : (
              <p className="mt-2 text-xs text-neutral-500">
                La primera valoración aparecerá aquí cuando sea recibida.
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
                    <article
                      key={
                        rating
                      }
                      className="rounded-[22px] border border-black/[0.05] bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.02)]"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-xl">
                            {
                              meta.emoji
                            }
                          </div>

                          <p className="mt-2 text-sm font-semibold text-neutral-900">
                            {
                              meta.label
                            }
                          </p>
                        </div>

                        <p className="text-2xl font-semibold tracking-[-0.05em] text-neutral-950">
                          {
                            count
                          }
                        </p>
                      </div>

                      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-neutral-100">
                        <div
                          className="h-full rounded-full bg-neutral-950"
                          style={{
                            width: `${percent}%`,
                          }}
                        />
                      </div>

                      <p className="mt-2 text-[10px] font-medium text-neutral-500">
                        {Math.round(
                          percent
                        )}
                        % del total
                      </p>
                    </article>
                  );
                }
              )}
            </div>

            <div className="mt-6 grid gap-5 xl:grid-cols-[0.85fr_1.15fr]">
              <article className="rounded-[24px] border border-black/[0.05] bg-[#f7f6f4] p-5 sm:p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                      Tendencia
                    </p>

                    <h3 className="mt-2 text-base font-semibold tracking-[-0.025em] text-neutral-950">
                      Respuestas por día
                    </h3>
                  </div>

                  <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-medium text-neutral-600">
                    {periodLabel(
                      days
                    )}
                  </span>
                </div>

                <TrendChart
                  data={
                    trend
                  }
                />

                <div className="mt-5 border-t border-black/[0.06] pt-4">
                  <p className="text-[11px] leading-5 text-neutral-500">
                    Promedio actual{" "}
                    <strong className="font-semibold text-neutral-800">
                      {average.toLocaleString(
                        "es-CL",
                        {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 2,
                        }
                      )}
                      /4
                    </strong>
                    .
                  </p>
                </div>
              </article>

              <article className="rounded-[24px] border border-black/[0.05] bg-white p-5 sm:p-6">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                      Últimos comentarios
                    </p>

                    <h3 className="mt-2 text-base font-semibold tracking-[-0.025em] text-neutral-950">
                      Contexto de la opinión
                    </h3>
                  </div>

                  <span className="text-[10px] text-neutral-400">
                    {comments.length} con comentario
                  </span>
                </div>

                <div className="mt-4 max-h-[430px] space-y-3 overflow-y-auto pr-1">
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

                        const device =
                          DEVICE_LABELS[
                            String(
                              item.device_type ||
                                ""
                            ).toLowerCase()
                          ] ||
                          item.device_type ||
                          null;

                        const tech =
                          [
                            device,
                            item.os_name,
                            item.browser_name,
                          ]
                            .filter(
                              Boolean
                            )
                            .join(
                              " · "
                            );

                        const location =
                          [
                            item.commune ||
                              item.city,
                            item.region_code,
                            item.country_code,
                          ]
                            .filter(
                              Boolean
                            )
                            .join(
                              " · "
                            );

                        return (
                          <article
                            key={
                              item.id
                            }
                            className="rounded-[20px] border border-black/[0.04] bg-[#f7f6f4] p-4"
                          >
                            <div className="flex items-start justify-between gap-4">
                              <p className="text-sm font-semibold text-neutral-900">
                                {
                                  meta.emoji
                                }{" "}
                                {
                                  meta.label
                                }
                              </p>

                              <span className="shrink-0 text-[10px] text-neutral-400">
                                {formatDate(
                                  item.created_at,
                                  {
                                    day: "2-digit",
                                    month: "2-digit",
                                    year: "numeric",
                                  }
                                )}
                              </span>
                            </div>

                            <p className="mt-3 text-sm leading-6 text-neutral-700">
                              {
                                item.comment
                              }
                            </p>

                            <div className="mt-4 flex flex-wrap gap-2">
                              <ContextPill>
                                {item.page_path ||
                                  "/"}
                              </ContextPill>

                              <ContextPill>
                                {
                                  tech
                                }
                              </ContextPill>

                              <ContextPill>
                                {
                                  location
                                }
                              </ContextPill>
                            </div>
                          </article>
                        );
                      }
                    )
                  ) : (
                    <div className="rounded-[20px] bg-[#f7f6f4] px-4 py-8 text-center">
                      <p className="text-xs text-neutral-500">
                        Hay valoraciones en este período, pero todavía sin comentarios escritos.
                      </p>
                    </div>
                  )}
                </div>
              </article>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  ADMIN_NOTIFICATION_READ_EVENT,
  ADMIN_NOTIFICATION_RECEIVED_EVENT,
  ADMIN_NOTIFICATIONS_READ_ALL_EVENT,
  listAdminNotifications,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "@/services/adminNotifications.service";

const PAGE_LIMIT =
  15;

function BellIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-[19px] w-[19px]"
      aria-hidden="true"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" />
      <path d="M10 21h4" />
    </svg>
  );
}

function ContactIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M7 18.5 3.5 21v-5.2A8 8 0 1 1 7 18.5Z" />
      <path d="M8 10h8M8 14h5" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 6h16v12H4V6Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="m5 7 7 6 7-6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ReviewIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="11"
        cy="11"
        r="6"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="m15.5 15.5 4 4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DraftIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M6 3h8l4 4v14H6V3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M14 3v5h5M9 13h6M9 17h4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="8"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="m8.5 12 2.2 2.2 4.8-5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function LostIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="12"
        cy="12"
        r="8"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="m9 9 6 6M15 9l-6 6"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PaymentIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="3.5"
        y="6"
        width="17"
        height="12"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M3.5 10h17M7 15h4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MessageIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 5h14v10H9l-4 4V5Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PackageIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="m4 7.5 8 4.5 8-4.5M12 12v9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
    </svg>
  );
}


function OrderIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M6 7h12l1 14H5L6 7Z" />
      <path d="M9 9V6a3 3 0 0 1 6 0v3" />
    </svg>
  );
}

function QuotationIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" />
      <circle cx="12" cy="12" r="2.75" />
    </svg>
  );
}


function timeAgo(
  value
) {
  if (!value) {
    return "";
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime()
    )
  ) {
    return "";
  }

  const seconds =
    Math.max(
      0,
      Math.floor(
        (
          Date.now() -
          date.getTime()
        ) /
          1000
      )
    );

  if (
    seconds <
    60
  ) {
    return "Ahora";
  }

  const minutes =
    Math.floor(
      seconds /
        60
    );

  if (
    minutes <
    60
  ) {
    return `Hace ${minutes} min`;
  }

  const hours =
    Math.floor(
      minutes /
        60
    );

  if (
    hours <
    24
  ) {
    return `Hace ${hours} h`;
  }

  const days =
    Math.floor(
      hours /
        24
    );

  if (
    days ===
    1
  ) {
    return "Ayer";
  }

  if (
    days <
    7
  ) {
    return `Hace ${days} días`;
  }

  return new Intl.DateTimeFormat(
    "es-CL",
    {
      day:
        "2-digit",

      month:
        "2-digit",

      year:
        "2-digit",

      timeZone:
        "America/Santiago",
    }
  ).format(
    date
  );
}

function getNotificationVisual({
  type,
  title,
  message,
}) {
  const normalizedType =
    String(type || "")
      .trim()
      .toUpperCase();

  const searchableText =
    `${normalizedType} ${title || ""} ${message || ""}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase();

  if (
    searchableText.includes("LOST") ||
    searchableText.includes("PERDIDA") ||
    searchableText.includes("PERDIDO")
  ) {
    return {
      icon: "lost",
      className:
        "border-red-100 bg-red-50 text-red-600",
    };
  }

  if (
    searchableText.includes("WON") ||
    searchableText.includes("GANADA") ||
    searchableText.includes("GANADO")
  ) {
    return {
      icon: "won",
      className:
        "border-emerald-100 bg-emerald-50 text-emerald-700",
    };
  }

  if (
    searchableText.includes("PAYMENT") ||
    searchableText.includes("PAGO") ||
    searchableText.includes("TRANSFERENCIA")
  ) {
    return {
      icon: "payment",
      className:
        "border-emerald-100 bg-emerald-50 text-emerald-700",
    };
  }

  if (
    normalizedType ===
      "QUOTATION_VIEWED" ||
    searchableText.includes("VISUALIZ")
  ) {
    return {
      icon: "viewed",
      className:
        "border-sky-100 bg-sky-50 text-sky-700",
    };
  }

  if (
    searchableText.includes("IN_REVIEW") ||
    searchableText.includes("REVISION")
  ) {
    return {
      icon: "review",
      className:
        "border-amber-100 bg-amber-50 text-amber-700",
    };
  }

  if (
    searchableText.includes("SENT") ||
    searchableText.includes("ENVIADA") ||
    searchableText.includes("ENVIADO")
  ) {
    return {
      icon: "mail",
      className:
        "border-indigo-100 bg-indigo-50 text-indigo-700",
    };
  }

  if (
    searchableText.includes("DRAFT") ||
    searchableText.includes("BORRADOR")
  ) {
    return {
      icon: "draft",
      className:
        "border-slate-200 bg-slate-100 text-slate-700",
    };
  }

  if (
    normalizedType ===
      "ORDER_NEW" ||
    searchableText.includes("PEDIDO") ||
    searchableText.includes("ORDER")
  ) {
    return {
      icon: "package",
      className:
        "border-violet-100 bg-violet-50 text-violet-700",
    };
  }

  if (
    searchableText.includes("CONTACT") ||
    searchableText.includes("WHATSAPP") ||
    searchableText.includes("MENSAJE")
  ) {
    return {
      icon: "message",
      className:
        "border-teal-100 bg-teal-50 text-teal-700",
    };
  }

  return {
    icon: "contact",
    className:
      "border-orange-100 bg-orange-50 text-orange-700",
  };
}

function NotificationIcon({
  type,
  title,
  message,
}) {
  const visual =
    getNotificationVisual({
      type,
      title,
      message,
    });

  const icon =
    visual.icon === "package"
      ? <PackageIcon />
      : visual.icon === "viewed"
        ? <QuotationIcon />
        : visual.icon === "mail"
          ? <MailIcon />
          : visual.icon === "review"
            ? <ReviewIcon />
            : visual.icon === "draft"
              ? <DraftIcon />
              : visual.icon === "won"
                ? <CheckIcon />
                : visual.icon === "lost"
                  ? <LostIcon />
                  : visual.icon === "payment"
                    ? <PaymentIcon />
                    : visual.icon === "message"
                      ? <MessageIcon />
                      : <ContactIcon />;

  return (
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border ${visual.className}`}
    >
      {icon}
    </span>
  );
}

export default function AdminNotificationCenter() {
  const router =
    useRouter();

  const containerRef =
    useRef(null);

  const [
    open,
    setOpen,
  ] =
    useState(false);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    actionBusy,
    setActionBusy,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState("");

  const [
    notifications,
    setNotifications,
  ] =
    useState([]);

  const [
    unreadCount,
    setUnreadCount,
  ] =
    useState(0);

  const unreadLabel =
    unreadCount >
    99
      ? "99+"
      : String(
          unreadCount
        );

  const visibleNotifications =
    useMemo(
      () =>
        notifications.slice(
          0,
          PAGE_LIMIT
        ),
      [
        notifications,
      ]
    );

  const loadNotifications =
    async (
      signal
    ) => {
      try {
        setLoading(
          true
        );

        setError(
          ""
        );

        const response =
          await listAdminNotifications({
            page:
              1,

            limit:
              PAGE_LIMIT,

            signal,
          });

        setNotifications(
          Array.isArray(
            response
              ?.notifications
          )
            ? response
                .notifications
            : []
        );

        setUnreadCount(
          Number(
            response
              ?.unread_count ||
              0
          )
        );
      } catch (
        requestError
      ) {
        if (
          requestError
            ?.name ===
          "AbortError"
        ) {
          return;
        }

        setError(
          requestError
            ?.message ||
            "No fue posible cargar las notificaciones."
        );
      } finally {
        if (
          !signal
            ?.aborted
        ) {
          setLoading(
            false
          );
        }
      }
    };

  useEffect(
    () => {
      const controller =
        new AbortController();

      loadNotifications(
        controller.signal
      );

      return () => {
        controller.abort();
      };
    },
    []
  );

  useEffect(
    () => {
      const handleReceived =
        (
          event
        ) => {
          const notification =
            event
              ?.detail;

          if (
            !notification?.id
          ) {
            return;
          }

          setNotifications(
            (
              current
            ) => {
              const existing =
                current.find(
                  (
                    item
                  ) =>
                    item.id ===
                    notification.id
                );

              if (
                existing
              ) {
                return current;
              }

              return [
                {
                  ...notification,
                  is_read:
                    false,
                  read_at:
                    null,
                },
                ...current,
              ].slice(
                0,
                PAGE_LIMIT
              );
            }
          );

          setUnreadCount(
            (
              current
            ) =>
              current +
              1
          );
        };

      const handleRead =
        (
          event
        ) => {
          const notificationId =
            event
              ?.detail
              ?.notification_id;

          if (
            !notificationId
          ) {
            return;
          }

          let wasUnread =
            false;

          setNotifications(
            (
              current
            ) =>
              current.map(
                (
                  item
                ) => {
                  if (
                    item.id !==
                    notificationId
                  ) {
                    return item;
                  }

                  if (
                    !item.is_read
                  ) {
                    wasUnread =
                      true;
                  }

                  return {
                    ...item,

                    is_read:
                      true,

                    read_at:
                      item.read_at ||
                      new Date()
                        .toISOString(),
                  };
                }
              )
          );

          if (
            wasUnread
          ) {
            setUnreadCount(
              (
                current
              ) =>
                Math.max(
                  0,
                  current -
                    1
                )
            );
          }
        };

      const handleReadAll =
        () => {
          setNotifications(
            (
              current
            ) =>
              current.map(
                (
                  item
                ) => ({
                  ...item,

                  is_read:
                    true,

                  read_at:
                    item.read_at ||
                    new Date()
                      .toISOString(),
                })
              )
          );

          setUnreadCount(
            0
          );
        };

      window.addEventListener(
        ADMIN_NOTIFICATION_RECEIVED_EVENT,
        handleReceived
      );

      window.addEventListener(
        ADMIN_NOTIFICATION_READ_EVENT,
        handleRead
      );

      window.addEventListener(
        ADMIN_NOTIFICATIONS_READ_ALL_EVENT,
        handleReadAll
      );

      return () => {
        window.removeEventListener(
          ADMIN_NOTIFICATION_RECEIVED_EVENT,
          handleReceived
        );

        window.removeEventListener(
          ADMIN_NOTIFICATION_READ_EVENT,
          handleRead
        );

        window.removeEventListener(
          ADMIN_NOTIFICATIONS_READ_ALL_EVENT,
          handleReadAll
        );
      };
    },
    []
  );

  useEffect(
    () => {
      if (
        !open
      ) {
        return undefined;
      }

      const handlePointerDown =
        (
          event
        ) => {
          if (
            containerRef
              .current &&
            !containerRef
              .current
              .contains(
                event.target
              )
          ) {
            setOpen(
              false
            );
          }
        };

      const handleKeyDown =
        (
          event
        ) => {
          if (
            event.key ===
            "Escape"
          ) {
            setOpen(
              false
            );
          }
        };

      document.addEventListener(
        "pointerdown",
        handlePointerDown
      );

      window.addEventListener(
        "keydown",
        handleKeyDown
      );

      return () => {
        document.removeEventListener(
          "pointerdown",
          handlePointerDown
        );

        window.removeEventListener(
          "keydown",
          handleKeyDown
        );
      };
    },
    [
      open,
    ]
  );

  const markAsRead =
    async (
      notification
    ) => {
      if (
        notification
          .is_read
      ) {
        return;
      }

      setNotifications(
        (
          current
        ) =>
          current.map(
            (
              item
            ) =>
              item.id ===
              notification.id
                ? {
                    ...item,

                    is_read:
                      true,

                    read_at:
                      new Date()
                        .toISOString(),
                  }
                : item
          )
      );

      setUnreadCount(
        (
          current
        ) =>
          Math.max(
            0,
            current - 1
          )
      );

      try {
        await markAdminNotificationRead(
          notification.id
        );

        window.dispatchEvent(
          new CustomEvent(
            ADMIN_NOTIFICATION_READ_EVENT,
            {
              detail: {
                notification_id:
                  notification.id,
              },
            }
          )
        );
      } catch {
        await loadNotifications();
      }
    };

  const openNotification =
    async (
      notification
    ) => {
      await markAsRead(
        notification
      );

      setOpen(
        false
      );

      if (
        notification
          .href
      ) {
        router.push(
          notification.href
        );
      }
    };

  const handleReadAll =
    async () => {
      if (
        unreadCount ===
          0 ||
        actionBusy
      ) {
        return;
      }

      try {
        setActionBusy(
          true
        );

        setNotifications(
          (
            current
          ) =>
            current.map(
              (
                item
              ) => ({
                ...item,

                is_read:
                  true,

                read_at:
                  item.read_at ||
                  new Date()
                    .toISOString(),
              })
            )
        );

        setUnreadCount(
          0
        );

        await markAllAdminNotificationsRead();

        window.dispatchEvent(
          new CustomEvent(
            ADMIN_NOTIFICATIONS_READ_ALL_EVENT
          )
        );
      } catch (
        requestError
      ) {
        setError(
          requestError
            ?.message ||
            "No fue posible marcar las notificaciones."
        );

        await loadNotifications();
      } finally {
        setActionBusy(
          false
        );
      }
    };

  return (
    <div
      ref={
        containerRef
      }
      className="relative"
    >
      <button
        type="button"
        onClick={() =>
          setOpen(
            (
              current
            ) =>
              !current
          )
        }
        aria-label={
          unreadCount >
          0
            ? `Notificaciones, ${unreadCount} sin leer`
            : "Notificaciones"
        }
        aria-expanded={
          open
        }
        className={`relative flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-200 ${
          open
            ? "!border-black !bg-black !text-white shadow-[0_8px_24px_rgba(0,0,0,.14)]"
            : "border-black/10 bg-white !text-black shadow-[0_4px_14px_rgba(0,0,0,.04)] hover:!border-black hover:!bg-black hover:!text-white"
        }`}
      >
        <BellIcon />

        {unreadCount >
          0 && (
          <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#e6312b] px-1 text-[9px] font-bold leading-none text-white shadow-[0_3px_10px_rgba(230,49,43,.35)]">
            {
              unreadLabel
            }
          </span>
        )}
      </button>

      {open && (
        <div className="fixed left-4 right-4 top-[78px] z-[210] overflow-hidden rounded-[26px] border border-black/[0.08] bg-white shadow-[0_28px_90px_rgba(0,0,0,.16)] sm:absolute sm:left-auto sm:right-0 sm:top-12 sm:w-[430px]">
          <div className="flex items-start justify-between gap-4 border-b border-black/[0.07] px-5 py-5 sm:px-6">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-neutral-400">
                Laminati · Backoffice
              </p>

              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                <h2 className="text-[1.65rem] font-bold leading-none tracking-[-0.045em] text-neutral-950">
                  Notificaciones
                </h2>

                {unreadCount >
                  0 && (
                  <span className="rounded-full bg-[#fff1f0] px-2 py-1 text-[10px] font-bold leading-none text-[#e6312b]">
                    {
                      unreadCount
                    }{" "}
                    nuevas
                  </span>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={
                handleReadAll
              }
              disabled={
                unreadCount ===
                  0 ||
                actionBusy
              }
              className="shrink-0 whitespace-nowrap pt-1 text-[12px] font-semibold text-neutral-500 transition hover:text-black disabled:cursor-default disabled:opacity-40"
            >
              Marcar leídas
            </button>
          </div>

          <div className="max-h-[min(560px,calc(100vh-160px))] overflow-y-auto">
            {loading && (
              <div className="px-5 py-10 text-center text-sm text-neutral-400">
                Cargando
                notificaciones...
              </div>
            )}

            {!loading &&
              error && (
                <div className="m-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                  <p className="text-sm text-red-700">
                    {
                      error
                    }
                  </p>

                  <button
                    type="button"
                    onClick={() =>
                      loadNotifications()
                    }
                    className="mt-2 text-xs font-semibold text-red-700 underline"
                  >
                    Reintentar
                  </button>
                </div>
              )}

            {!loading &&
              !error &&
              visibleNotifications
                .length ===
                0 && (
                <div className="px-5 py-12 text-center">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-neutral-100 text-neutral-500">
                    <BellIcon />
                  </div>

                  <p className="mt-3 text-sm font-semibold text-neutral-800">
                    Sin notificaciones
                  </p>

                  <p className="mt-1 text-xs text-neutral-400">
                    Los nuevos contactos y pedidos aparecerán aquí.
                  </p>
                </div>
              )}

            {!loading &&
              visibleNotifications
                .length >
                0 && (
                <div className="divide-y divide-black/[0.07]">
                  {visibleNotifications.map(
                    (
                      notification
                    ) => (
                      <button
                        key={
                          notification.id
                        }
                        type="button"
                        onClick={() =>
                          openNotification(
                            notification
                          )
                        }
                        className={`relative flex w-full items-start gap-4 px-5 py-4 text-left transition hover:bg-neutral-50 sm:px-6 ${
                          notification.is_read
                            ? "bg-white"
                            : "bg-[#fcfcfb]"
                        }`}
                      >
                        {!notification
                          .is_read && (
                          <span className="absolute left-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#e6312b]" />
                        )}

                        <NotificationIcon
                            type={notification.type}
                            title={notification.title}
                            message={notification.message}
                          />

                        <span className="min-w-0 flex-1">
                          <span className="flex items-start justify-between gap-3">
                            <span
                              className={`block line-clamp-2 text-[14px] leading-[1.25] tracking-[-0.015em] ${
                                notification.is_read
                                  ? "font-semibold text-neutral-800"
                                  : "font-semibold text-neutral-950"
                              }`}
                            >
                              {
                                notification.title
                              }
                            </span>

                            <span className="shrink-0 pt-0.5 text-[10px] font-medium text-neutral-400">
                              {timeAgo(
                                notification.created_at
                              )}
                            </span>
                          </span>

                          <span className="mt-2 block text-[13px] font-medium leading-[1.5] text-neutral-600">
                            {
                              notification.message
                            }
                          </span>
                        </span>
                      </button>
                    )
                  )}
                </div>
              )}
          </div>

          <div className="border-t border-black/[0.07] bg-[#fafafa] px-6 py-3.5">
            <p className="text-center text-[10px] font-medium leading-4 text-neutral-400">
              Las notificaciones se guardan en Laminatiword y no se pierden al recargar.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

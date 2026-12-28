"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";

import {
  useRouter,
} from "next/navigation";

import {
  QRCodeSVG,
} from "qrcode.react";

import {
  apiRequest,
} from "@/services/api";

/* =========================================
   HELPERS
========================================= */
function normalizeStatus(
  value
) {
  return String(
    value ||
    ""
  )
    .trim()
    .toUpperCase();
}



function formatPrice(
  value
) {
  const number =
    Number(value);

  if (
    !Number.isFinite(
      number
    )
  ) {
    return "$0";
  }

  return new Intl.NumberFormat(
    "es-CL",
    {
      style:
        "currency",
      currency:
        "CLP",
      maximumFractionDigits:
        0,
    }
  ).format(
    number
  );
}

function getPickupLabel(
  status
) {
  const normalized =
    normalizeStatus(
      status
    );

  if (
    normalized ===
    "ACTIVE"
  ) {
    return {
      label:
        "Listo para retiro",
      className:
        "border-emerald-200 bg-emerald-50 text-emerald-700",
    };
  }

  if (
    normalized ===
    "USED"
  ) {
    return {
      label:
        "Entregado",
      className:
        "border-neutral-200 bg-neutral-100 text-neutral-600",
    };
  }

  if (
    normalized ===
    "REVOKED"
  ) {
    return {
      label:
        "Revocado",
      className:
        "border-red-200 bg-red-50 text-red-700",
    };
  }

  if (
    normalized ===
    "EXPIRED"
  ) {
    return {
      label:
        "Vencido",
      className:
        "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  return {
    label:
      "Preparando pedido",
    className:
      "border-amber-200 bg-amber-50 text-amber-700",
  };
}

function getFulfillmentLabel(
  status
) {
  const normalized =
    normalizeStatus(
      status
    );

  const labels = {
    PENDING:
      "Pendiente",
    PREPARING:
      "Preparando",
    READY_FOR_PICKUP:
      "Listo para retiro",
    DELIVERED:
      "Entregado",
    CANCELLED:
      "Cancelado",
  };

  return (
    labels[
      normalized
    ] ||
    normalized ||
    "—"
  );
}

function getOrderStage(item) {
  const pickup = normalizeStatus(item.pickup_data?.pickup?.status);
  const fulfillment = normalizeStatus(item.pickup_data?.order?.fulfillment_status);
  if (pickup === "USED" || fulfillment === "DELIVERED") return "DELIVERED";
  if (pickup === "ACTIVE") return "READY";
  return "REVIEW";
}

const pickupDateFormatter = new Intl.DateTimeFormat("es-CL", {
  dateStyle: "medium",
  timeZone: "America/Santiago",
});

const pickupTimeFormatter = new Intl.DateTimeFormat("es-CL", {
  timeStyle: "short",
  hourCycle: "h23",
  timeZone: "America/Santiago",
});

function PickupTimestamp({ value, fallback = null }) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return fallback;

  return (
    <time dateTime={date.toISOString()} className="block tabular-nums">
      <span className="block">{pickupDateFormatter.format(date)}</span>
      <span className="block font-medium">{pickupTimeFormatter.format(date)} Hrs</span>
    </time>
  );
}

/* =========================================
   PAGE
========================================= */
export default function AdminRetirosPage() {
  const router =
    useRouter();

  const videoRef =
    useRef(null);

  const scannerControlsRef =
    useRef(null);

  const scannerLockRef =
    useRef(false);

  const [
    authLoading,
    setAuthLoading,
  ] =
    useState(true);

  const [
    currentRole,
    setCurrentRole,
  ] =
    useState("");

  const isAdmin =
    normalizeStatus(
      currentRole
    ) === "ADMIN";

  const isSeller =
    normalizeStatus(
      currentRole
    ) === "VENDEDOR";

  const canOperatePickup =
    isAdmin ||
    isSeller;

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    orders,
    setOrders,
  ] =
    useState([]);

  const [stageFilter, setStageFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  const [
    selectedOrderId,
    setSelectedOrderId,
  ] =
    useState("");

  const [
    activeTab,
    setActiveTab,
  ] =
    useState(
      "ORDERS"
    );

  const [
    pageError,
    setPageError,
  ] =
    useState("");

  const [
    pageMessage,
    setPageMessage,
  ] =
    useState("");

  const [
    activatingOrderId,
    setActivatingOrderId,
  ] =
    useState(null);

  const [
    scannerActive,
    setScannerActive,
  ] =
    useState(false);

  const [
    scannerStarting,
    setScannerStarting,
  ] =
    useState(false);

  const [
    scannerError,
    setScannerError,
  ] =
    useState("");

  const [
    detectedToken,
    setDetectedToken,
  ] =
    useState("");

  const [
    manualToken,
    setManualToken,
  ] =
    useState("");

  const [
    confirmingDelivery,
    setConfirmingDelivery,
  ] =
    useState(false);

  const [
    deliveryResult,
    setDeliveryResult,
  ] =
    useState(null);

  /* =========================================
     AUTH ADMIN
  ========================================= */
  useEffect(
    () => {
      let active =
        true;

      const validate =
        async () => {
          try {
            const response =
              await apiRequest(
                "/auth/me"
              );

            const role =
              normalizeStatus(
                response
                  ?.user
                  ?.role
              );

            if (
              !response
                ?.success ||
              ![
                "ADMIN",
                "VENDEDOR",
              ].includes(
                role
              )
            ) {
              throw new Error(
                "Acceso al módulo de retiros requerido"
              );
            }

            if (
              active
            ) {
              setCurrentRole(
                role
              );
            }
          } catch {
            if (
              typeof window !==
              "undefined"
            ) {
              localStorage.removeItem(
                "user"
              );
            }

            router.replace(
              "/login"
            );
          } finally {
            if (
              active
            ) {
              setAuthLoading(
                false
              );
            }
          }
        };

      validate();

      return () => {
        active =
          false;
      };
    },
    [
      router,
    ]
  );

  /* =========================================
     DETENER CÁMARA
  ========================================= */
  const stopScanner =
    useCallback(
      () => {
        try {
          scannerControlsRef
            .current
            ?.stop?.();
        } catch {
          // La cámara puede haberse detenido antes.
        }

        scannerControlsRef.current =
          null;

        scannerLockRef.current =
          false;

        setScannerActive(
          false
        );

        if (
          videoRef.current
            ?.srcObject
        ) {
          try {
            const tracks =
              videoRef.current
                .srcObject
                .getTracks?.() ||
              [];

            tracks.forEach(
              (
                track
              ) =>
                track.stop()
            );
          } catch {
            // Sin acción.
          }

          videoRef.current.srcObject =
            null;
        }
      },
      []
    );

  useEffect(
    () => {
      return () => {
        stopScanner();
      };
    },
    [
      stopScanner,
    ]
  );

  /* =========================================
     CARGAR PEDIDOS APROBADOS + PICKUP
  ========================================= */
  const loadOrders =
    useCallback(
      async () => {
        if (
          authLoading
        ) {
          return;
        }

        try {
          setLoading(
            true
          );

          setPageError(
            ""
          );

          const response =
            await apiRequest(
              "/payments/admin/bank-transfer-proofs?status=APPROVED&limit=100&offset=0"
            );

          const proofs =
            Array.isArray(
              response
                ?.data
                ?.proofs
            )
              ? response
                  .data
                  .proofs
              : [];

          const unique =
            new Map();

          proofs.forEach(
            (
              proof
            ) => {
              if (
                !proof
                  ?.order_id
              ) {
                return;
              }

              if (
                normalizeStatus(
                  proof
                    .payment_status
                ) !==
                "PAID"
              ) {
                return;
              }

              if (
                !unique.has(
                  proof
                    .order_id
                )
              ) {
                unique.set(
                  proof
                    .order_id,
                  proof
                );
              }
            }
          );

          const enriched =
            await Promise.all(
              Array.from(
                unique.values()
              ).map(
                async (
                  proof
                ) => {
                  try {
                    const pickupResponse =
                      await apiRequest(
                        `/pickups/orders/${encodeURIComponent(
                          proof
                            .order_id
                        )}`
                      );

                    return {
                      ...proof,

                      pickup_data:
                        pickupResponse
                          ?.data ||
                        null,
                    };
                  } catch (
                    error
                  ) {
                    return {
                      ...proof,

                      pickup_data:
                        null,

                      pickup_error:
                        error
                          ?.message ||
                        "No fue posible cargar el retiro.",
                    };
                  }
                }
              )
            );

          enriched.sort(
            (
              a,
              b
            ) => {
              const aDelivered =
                normalizeStatus(
                  a
                    ?.pickup_data
                    ?.order
                    ?.fulfillment_status
                ) ===
                "DELIVERED";

              const bDelivered =
                normalizeStatus(
                  b
                    ?.pickup_data
                    ?.order
                    ?.fulfillment_status
                ) ===
                "DELIVERED";

              if (
                aDelivered !==
                bDelivered
              ) {
                return aDelivered
                  ? 1
                  : -1;
              }

              return String(
                b
                  .order_number ||
                ""
              ).localeCompare(
                String(
                  a
                    .order_number ||
                  ""
                )
              );
            }
          );

          setOrders(
            enriched
          );

          setSelectedOrderId(
            (
              current
            ) => {
              if (
                current &&
                enriched.some(
                  (
                    item
                  ) =>
                    item
                      .order_id ===
                    current
                )
              ) {
                return current;
              }

              const firstOpen =
                enriched.find(
                  (
                    item
                  ) =>
                    normalizeStatus(
                      item
                        ?.pickup_data
                        ?.order
                        ?.fulfillment_status
                    ) !==
                    "DELIVERED"
                );

              return (
                firstOpen
                  ?.order_id ||
                enriched[0]
                  ?.order_id ||
                ""
              );
            }
          );
        } catch (
          error
        ) {
          if (
            error?.status ===
              401 ||
            error?.status ===
              403
          ) {
            router.replace(
              "/login"
            );

            return;
          }

          setPageError(
            error?.message ||
              "No fue posible cargar los retiros."
          );
        } finally {
          setLoading(
            false
          );
        }
      },
      [
        authLoading,
        router,
      ]
    );

  useEffect(() => {
    const timer = window.setTimeout(loadOrders, 0);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const stageCounts = { REVIEW: 0, READY: 0, DELIVERED: 0 };
  for (const order of orders) stageCounts[getOrderStage(order)] += 1;

  const query = search.trim().toLocaleLowerCase("es-CL");
  const visibleOrders = orders.filter((order) =>
    (stageFilter === "ALL" || getOrderStage(order) === stageFilter) &&
    [order.order_number, order.customer_name, order.email].some((value) =>
      String(value ?? "").toLocaleLowerCase("es-CL").includes(query)
    )
  );
  const selectedOrder = visibleOrders.find((order) => order.order_id === selectedOrderId)
    ?? visibleOrders[0]
    ?? null;

  const selectedPickup =
    selectedOrder
      ?.pickup_data
      ?.pickup ||
    null;

  const selectedPickupStatus =
    normalizeStatus(
      selectedPickup
        ?.status
    );

  const selectedFulfillmentStatus =
    normalizeStatus(
      selectedOrder
        ?.pickup_data
        ?.order
        ?.fulfillment_status
    );

  const selectedTaxDocument =
    selectedOrder
      ?.pickup_data
      ?.tax_document ||
    null;

  const selectedDteStatus =
    normalizeStatus(
      selectedTaxDocument
        ?.status
    );

  const selectedDteAccepted =
    selectedDteStatus ===
    "ACCEPTED";

  const selectedQrValue =
    selectedPickup
      ?.qr
      ?.value ||
    selectedPickup
      ?.qr
      ?.token ||
    null;

  /* =========================================
     MARCAR LISTO PARA RETIRO
  ========================================= */
  const activatePickup =
    async (
      orderId
    ) => {
      if (!canOperatePickup) {
        setPageError(
          "No tienes permisos para marcar este pedido como listo para retiro."
        );
        return;
      }

      if (
        selectedOrder
          ?.order_id ===
          orderId &&
        !selectedDteAccepted
      ) {
        setPageError(
          selectedTaxDocument
            ? `El DTE todavía no está ACCEPTED (estado actual: ${selectedDteStatus || "DESCONOCIDO"}). No se puede habilitar el retiro todavía.`
            : "El pedido está pagado, pero todavía no posee un DTE preparado y aceptado. Emite el documento antes de habilitar el retiro."
        );
        return;
      }

      try {
        setActivatingOrderId(
          orderId
        );

        setPageError(
          ""
        );

        setPageMessage(
          ""
        );

        const response =
          await apiRequest(
            `/pickups/admin/orders/${encodeURIComponent(
              orderId
            )}/activate`,
            {
              method:
                "POST",
            }
          );

        setPageMessage(
          response?.message ||
            "Pedido marcado como listo para retiro."
        );

        await loadOrders();
      } catch (
        error
      ) {
        setPageError(
          error?.message ||
            "No fue posible activar el retiro."
        );
      } finally {
        setActivatingOrderId(
          null
        );
      }
    };

  /* =========================================
     INICIAR LECTOR QR
  ========================================= */
  const startScanner =
    async () => {
      try {
        stopScanner();

        setScannerStarting(
          true
        );

        setScannerError(
          ""
        );

        setDetectedToken(
          ""
        );

        setDeliveryResult(
          null
        );

        scannerLockRef.current =
          false;

        const {
          BrowserQRCodeReader,
        } =
          await import(
            "@zxing/browser"
          );

        const reader =
          new BrowserQRCodeReader();

        const controls =
          await reader
            .decodeFromConstraints(
              {
                audio:
                  false,

                video: {
                  facingMode: {
                    ideal:
                      "environment",
                  },
                },
              },
              videoRef.current,
              (
                result
              ) => {
                if (
                  !result ||
                  scannerLockRef
                    .current
                ) {
                  return;
                }

                const text =
                  String(
                    result
                      .getText?.() ||
                    ""
                  ).trim();

                if (!text) {
                  return;
                }

                scannerLockRef.current =
                  true;

                setDetectedToken(
                  text
                );

                setManualToken(
                  text
                );

                stopScanner();
              }
            );

        scannerControlsRef.current =
          controls;

        setScannerActive(
          true
        );
      } catch (
        error
      ) {
        stopScanner();

        setScannerError(
          error?.message ||
            "No fue posible acceder a la cámara. Revisa los permisos del navegador."
        );
      } finally {
        setScannerStarting(
          false
        );
      }
    };

  /* =========================================
     CONFIRMAR ENTREGA

     El escaneo por cámara NO consume el QR.
     Sólo este botón llama POST /pickups/scan.
  ========================================= */
  const confirmDelivery =
    async () => {
      const token =
        String(
          detectedToken ||
          manualToken ||
          ""
        ).trim();

      if (!token) {
        setScannerError(
          "Escanea un QR o ingresa el código manualmente."
        );

        return;
      }

      try {
        setConfirmingDelivery(
          true
        );

        setScannerError(
          ""
        );

        setPageMessage(
          ""
        );

        const response =
          await apiRequest(
            "/pickups/scan",
            {
              method:
                "POST",

              body: {
                token,
              },
            }
          );

        setDeliveryResult(
          response
            ?.data ||
          null
        );

        setPageMessage(
          response?.message ||
            "Retiro confirmado correctamente."
        );

        setDetectedToken(
          ""
        );

        setManualToken(
          ""
        );

        stopScanner();

        await loadOrders();
      } catch (
        error
      ) {
        setScannerError(
          error?.message ||
            "No fue posible confirmar la entrega."
        );
      } finally {
        setConfirmingDelivery(
          false
        );
      }
    };

  /* =========================================
     LOGOUT
  ========================================= */
  const handleLogout =
    async () => {
      stopScanner();

      try {
        await apiRequest(
          "/auth/logout",
          {
            method:
              "POST",
          }
        );
      } catch {
        // La navegación al login debe continuar aunque falle el cierre remoto.
      }

      if (
        typeof window !==
        "undefined"
      ) {
        localStorage.removeItem(
          "user"
        );
      }

      router.replace(
        "/login"
      );

      router.refresh();
    };

  if (
    authLoading
  ) {
    return (
      <main className="min-h-[calc(100vh-72px)] bg-[#f5f4f1] px-5 py-12">
        <div className="mx-auto max-w-[1500px]">
          <div className="rounded-[2rem] border border-black/5 bg-white px-6 py-20 text-center shadow-sm">
            <p className="text-sm text-neutral-500">
              Validando acceso al módulo de retiros...
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-5 px-4 pt-6 pb-28 sm:px-6 lg:px-8 lg:pb-6">
      <div className="space-y-5">
        <section className="overflow-hidden rounded-[28px] border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,.05)]">
          <div className="h-[3px] bg-gradient-to-r from-red-400 via-pink-400 to-violet-600" />
          <div className="flex flex-col gap-5 px-6 py-6 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-neutral-400">
                Laminati · Backoffice
              </p>

              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-black">
                Retiros y lector QR
              </h1>

              <p className="mt-1 max-w-3xl text-sm text-neutral-500">
                Prepara los pedidos, visualiza el QR asociado a la compra
                y valida la entrega con la cámara del equipo.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {isAdmin ? (
                <Link
                  href="/admin"
                  className="flex h-11 items-center justify-center rounded-full border border-black/10 bg-white px-5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 hover:text-black"
                >
                  Carga de imágenes
                </Link>
              ) : null}

              <Link
                href="/admin/pagos"
                className="flex h-11 items-center justify-center rounded-full border border-black/10 bg-white px-5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 hover:text-black"
              >
                Pagos
              </Link>

              <Link
                href="/"
                className="flex h-11 items-center justify-center rounded-full border border-black/10 bg-white px-5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 hover:text-black"
              >
                Ver tienda
              </Link>

              <button
                type="button"
                onClick={
                  handleLogout
                }
                className="flex h-11 items-center justify-center rounded-full bg-black px-5 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        </section>

        {(pageError ||
          pageMessage) && (
          <section
            className={`rounded-2xl border px-5 py-4 text-sm ${
              pageError
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {
              pageError ||
              pageMessage
            }
          </section>
        )}

        <section className="rounded-[26px] border border-black/5 bg-white p-3 shadow-[0_1px_2px_rgba(0,0,0,.04)]">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                stopScanner();
                setActiveTab(
                  "ORDERS"
                );
              }}
              className={`rounded-full px-6 py-3 text-sm font-medium transition ${
                activeTab ===
                "ORDERS"
                  ? "bg-black text-white"
                  : "border border-black/10 bg-white text-neutral-700"
              }`}
            >
              Pedidos y QR
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab(
                  "SCANNER"
                );
              }}
              className={`rounded-full px-6 py-3 text-sm font-medium transition ${
                activeTab ===
                "SCANNER"
                  ? "bg-black text-white"
                  : "border border-black/10 bg-white text-neutral-700"
              }`}
            >
              Lector QR
            </button>

            <button
              type="button"
              onClick={
                loadOrders
              }
              className="ml-auto rounded-full border border-black/10 bg-white px-6 py-3 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50"
            >
              Actualizar
            </button>
          </div>
        </section>

        {activeTab ===
        "ORDERS" ? (
          <div className="space-y-5">
            <section aria-label="Filtrar pedidos por estado" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {[
                ["ALL", "Pedidos pagados", orders.length, "border-neutral-200 bg-white text-neutral-800"],
                ["REVIEW", "Por revisar", stageCounts.REVIEW, "border-amber-200 bg-amber-50 text-amber-900"],
                ["READY", "Listos para retiro", stageCounts.READY, "border-emerald-200 bg-emerald-50 text-emerald-900"],
                ["DELIVERED", "Entregados", stageCounts.DELIVERED, "border-violet-200 bg-violet-50 text-violet-900"],
              ].map(([stage, label, count, color]) => (
                <button
                  key={stage}
                  type="button"
                  aria-pressed={stageFilter === stage}
                  onClick={() => setStageFilter(stage)}
                  className={`rounded-3xl border p-4 text-left shadow-sm transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 sm:p-5 ${color} ${stageFilter === stage ? "ring-1 ring-current" : ""}`}
                >
                  <span className="block text-[10px] font-semibold uppercase tracking-[0.14em]">{label}</span>
                  <span className="mt-1 block text-3xl font-semibold tabular-nums">{count}</span>
                </button>
              ))}
            </section>
            <section aria-label="Gestión de pedidos" className="grid items-start gap-5 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
              <div className="overflow-hidden rounded-[26px] border border-black/5 bg-white shadow-[0_1px_2px_rgba(0,0,0,.04)]">
                <div className="border-b border-neutral-100 px-6 py-5">
                  <h2 className="text-base font-semibold text-neutral-950">Bandeja de retiros</h2>
                  <p role="status" className="mt-1 text-xs text-neutral-600">
                    {loading ? "Actualizando…" : `${visibleOrders.length} de ${orders.length} pedidos`}
                  </p>
                  <label className="mt-4 block">
                    <span className="sr-only">Buscar pedido</span>
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Buscar pedido, cliente o correo"
                      className="h-11 w-full rounded-xl border border-neutral-200 px-3 text-sm focus:border-black focus:outline-none"
                    />
                  </label>
                </div>

                {loading ? (
                  <p className="px-6 py-12 text-center text-sm text-neutral-600">Cargando pedidos…</p>
                ) : visibleOrders.length === 0 ? (
                  <p className="px-6 py-12 text-center text-sm text-neutral-600">
                    {orders.length ? "No hay pedidos que coincidan con los filtros." : "No hay pedidos pagados para mostrar."}
                  </p>
                ) : (
                  <ul className="max-h-[620px] divide-y divide-neutral-100 overflow-y-auto">
                    {visibleOrders.map((item) => {
                      const stage = getOrderStage(item);
                      const pickup = getPickupLabel(stage === "DELIVERED" ? "USED" : item.pickup_data?.pickup?.status);
                      const selected = item.order_id === selectedOrder?.order_id;
                      return (
                        <li key={item.order_id}>
                          <button
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setSelectedOrderId(item.order_id)}
                            className={`w-full border-l-4 px-4 py-4 text-left transition sm:px-5 ${selected ? "border-black bg-neutral-100" : "border-transparent hover:bg-neutral-50"}`}
                          >
                            <span className="flex flex-wrap items-center justify-between gap-2">
                              <span className="break-all text-sm font-semibold text-neutral-950">{item.order_number}</span>
                              <span className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold ${pickup.className}`}>{pickup.label}</span>
                            </span>
                            <span className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-neutral-600">
                              <span className="min-w-0 break-words">{item.customer_name || "Cliente"}</span>
                              <span className="font-semibold tabular-nums">{formatPrice(item.order_total)}</span>
                            </span>
                            {item.email && <span className="mt-1 block break-all text-xs text-neutral-600">{item.email}</span>}
                            {stage === "DELIVERED" && item.pickup_data?.pickup?.used_at && (
                              <span className="mt-2 block text-xs text-neutral-600">
                                Retirado
                                <PickupTimestamp value={item.pickup_data.pickup.used_at} />
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="rounded-[2rem] border border-black/5 bg-white p-6 shadow-sm sm:p-8">
                {!selectedOrder ? (
                  <div className="flex min-h-36 items-center justify-center text-center">
                    <p className="text-sm text-neutral-400">
                      Selecciona un pedido para ver su retiro.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-col gap-5 border-b border-neutral-100 pb-6 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                          Ficha del pedido
                        </p>

                        <h2 className="mt-2 text-2xl font-medium tracking-[-0.035em] text-neutral-950">
                          {
                            selectedOrder
                              .order_number
                          }
                        </h2>

                        <p className="mt-2 text-sm text-neutral-500">
                          {
                            selectedOrder
                              .customer_name ||
                            "Cliente"
                          }
                        </p>

                        <p className="mt-1 break-all text-xs text-neutral-600">
                          {
                            selectedOrder
                              .email ||
                            ""
                          }
                        </p>
                      </div>

                      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-5 py-4 text-neutral-950">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.16em] text-neutral-600">
                          Total
                        </p>

                        <p className="mt-1 text-2xl font-medium">
                          {formatPrice(
                            selectedOrder
                              .order_total
                          )}
                        </p>
                      </div>
                    </div>

                    <div className={`mt-5 grid gap-5 ${selectedQrValue ? "2xl:grid-cols-[minmax(0,1fr)_auto]" : ""}`}>
                      <div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="rounded-2xl border border-neutral-100 bg-neutral-50 p-5">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                              Pago
                            </p>

                            <p className="mt-2 text-lg font-medium text-emerald-700">
                              {
                                normalizeStatus(selectedOrder.payment_status) === "PAID"
                                  ? "Pagado"
                                  : selectedOrder.payment_status
                              }
                            </p>
                          </div>

                          <div className="rounded-2xl border border-neutral-100 bg-neutral-50 p-5">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                              Retiro
                            </p>

                            <p className="mt-2 text-lg font-medium text-neutral-950">
                              {getFulfillmentLabel(
                                selectedFulfillmentStatus
                              )}
                            </p>
                          </div>
                        </div>

                        {selectedOrder
                          .pickup_error && (
                          <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                            {
                              selectedOrder
                                .pickup_error
                            }
                          </div>
                        )}

                        {selectedPickup &&
                          selectedPickupStatus ===
                            "PENDING" && (
                            <div className="mt-6 rounded-[1.5rem] border border-amber-200 bg-amber-50 p-5">
                              <p className="text-sm font-medium text-amber-900">
                                El QR ya existe, pero el pedido todavía no está habilitado para entrega.
                              </p>

                              <p className="mt-2 text-xs leading-6 text-amber-700">
                                {selectedDteAccepted
                                  ? "El DTE ya está aceptado. Cuando el producto esté físicamente preparado, marca el pedido como listo para retiro."
                                  : selectedDteStatus ===
                                      "ISSUED"
                                    ? `La factura${selectedTaxDocument?.folio ? ` N°${selectedTaxDocument.folio}` : ""} ya fue emitida y enviada al SII. El retiro se habilitará automáticamente cuando sea aceptada.`
                                    : selectedTaxDocument
                                      ? `El documento tributario está en estado ${selectedDteStatus || "pendiente"}. El retiro se habilitará cuando sea aceptado por el SII.`
                                      : "El pedido está pagado, pero todavía no tiene DTE. Primero debes preparar y emitir el documento tributario."}
                              </p>

                              {!selectedDteAccepted &&
                              isAdmin ? (
                                <Link
                                  href={`/admin/pedidos/${encodeURIComponent(
                                    selectedOrder
                                      .order_id
                                  )}`}
                                  className="mt-4 inline-flex h-10 items-center rounded-full border border-amber-300 bg-white px-5 text-xs font-medium text-amber-900"
                                >
                                  {selectedTaxDocument
                                    ? "Ver documento tributario"
                                    : "Ir al pedido y emitir DTE"}
                                </Link>
                              ) : null}

                              {canOperatePickup ? (
                                <button
                                  type="button"
                                  disabled={
                                    activatingOrderId ===
                                      selectedOrder
                                        .order_id ||
                                    !selectedDteAccepted
                                  }
                                  onClick={() =>
                                    activatePickup(
                                      selectedOrder
                                        .order_id
                                    )
                                  }
                                  className="mt-4 h-11 rounded-full bg-black px-6 text-xs font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {activatingOrderId ===
                                  selectedOrder
                                    .order_id
                                    ? "Activando..."
                                    : !selectedDteAccepted
                                      ? "Esperando aceptación SII"
                                      : "Marcar listo para retiro"}
                                </button>
                              ) : null}
                            </div>
                          )}

                        {selectedPickupStatus ===
                          "ACTIVE" && (
                          <div className="mt-6 rounded-[1.5rem] border border-emerald-200 bg-emerald-50 p-5">
                            <p className="text-sm font-medium text-emerald-900">
                              Pedido listo para retiro.
                            </p>

                            <p className="mt-2 text-xs leading-6 text-emerald-700">
                              El cliente puede presentar el QR. Abre la pestaña Lector QR para validar la entrega.
                            </p>

                            <button
                              type="button"
                              onClick={() =>
                                setActiveTab(
                                  "SCANNER"
                                )
                              }
                              className="mt-4 h-11 rounded-full bg-black px-6 text-xs font-medium text-white transition hover:bg-neutral-800"
                            >
                              Abrir lector QR
                            </button>
                          </div>
                        )}

                        {getOrderStage(selectedOrder) === "DELIVERED" && (
                          <div className="mt-6 rounded-[1.5rem] border border-neutral-200 bg-neutral-50 p-5">
                            <p className="text-sm font-medium text-neutral-800">
                              Este pedido ya fue entregado.
                            </p>
                            <div className="mt-2 text-sm text-neutral-700">
                              <PickupTimestamp
                                value={selectedPickup?.used_at}
                                fallback="Fecha y hora de retiro sin registro."
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        {selectedQrValue ? (
                          <div className="rounded-[1.5rem] border border-neutral-200 bg-white p-5 shadow-sm">
                            <p className="mb-4 text-center text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                              QR de la compra
                            </p>

                            <div className="mx-auto flex aspect-square w-full max-w-[230px] items-center justify-center bg-white [&>svg]:h-auto [&>svg]:max-w-full">
                              <QRCodeSVG
                                value={
                                  selectedQrValue
                                }
                                size={
                                  210
                                }
                                level="M"
                                includeMargin={
                                  false
                                }
                              />
                            </div>

                            <p className="mt-4 text-center text-xs font-medium text-neutral-700">
                              {
                                selectedOrder
                                  .order_number
                              }
                            </p>

                            <p className="mt-1 text-center text-[10px] text-neutral-400">
                              {
                                getPickupLabel(
                                  selectedPickupStatus
                                ).label
                              }
                            </p>
                          </div>
                        ) : getOrderStage(selectedOrder) !== "DELIVERED" ? (
                          <p className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
                            {isSeller && selectedPickupStatus === "ACTIVE"
                              ? "Solicita al cliente su QR para confirmar la entrega."
                              : "QR de retiro no disponible."}
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </section>
          </div>
        ) : (
          <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="overflow-hidden rounded-[2rem] border border-black/5 bg-black p-5 shadow-sm sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
                    Cámara
                  </p>

                  <h2 className="mt-2 text-2xl font-medium text-white">
                    Lector QR
                  </h2>
                </div>

                {scannerActive ? (
                  <button
                    type="button"
                    onClick={
                      stopScanner
                    }
                    className="rounded-full border border-white/15 px-5 py-3 text-xs font-medium text-white transition hover:bg-white/10"
                  >
                    Detener cámara
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={
                      scannerStarting
                    }
                    onClick={
                      startScanner
                    }
                    className="rounded-full bg-white px-5 py-3 text-xs font-medium text-black transition hover:bg-neutral-100 disabled:opacity-50"
                  >
                    {scannerStarting
                      ? "Iniciando..."
                      : "Activar cámara"}
                  </button>
                )}
              </div>

              <div className="relative mt-6 aspect-[4/3] overflow-hidden rounded-[1.5rem] border border-white/10 bg-neutral-950">
                <video
                  ref={
                    videoRef
                  }
                  muted
                  playsInline
                  className="h-full w-full object-cover"
                />

                {!scannerActive &&
                  !scannerStarting && (
                    <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
                      <div>
                        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-white/10 bg-white/5">
                          <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            className="h-8 w-8 text-white/60"
                            aria-hidden="true"
                          >
                            <path d="M4 7V5a1 1 0 0 1 1-1h2M17 4h2a1 1 0 0 1 1 1v2M20 17v2a1 1 0 0 1-1 1h-2M7 20H5a1 1 0 0 1-1-1v-2" />
                            <path d="M8 8h3v3H8zM13 8h3v3h-3zM8 13h3v3H8zM13 13h3v3h-3z" />
                          </svg>
                        </div>

                        <p className="mt-4 text-sm text-white/60">
                          Activa la cámara y apunta al QR del cliente.
                        </p>
                      </div>
                    </div>
                  )}

                {scannerActive && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-[58%] w-[58%] rounded-3xl border-2 border-white shadow-[0_0_0_999px_rgba(0,0,0,0.25)]" />
                  </div>
                )}
              </div>

              <p className="mt-4 text-xs leading-6 text-white/45">
                La cámara sólo detecta el código. La entrega no se registra hasta presionar
                <span className="font-medium text-white/70">
                  {" "}
                  Confirmar entrega
                </span>
                .
              </p>
            </div>

            <div className="rounded-[2rem] border border-black/5 bg-white p-6 shadow-sm sm:p-8">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-neutral-400">
                Validación
              </p>

              <h2 className="mt-2 text-2xl font-medium tracking-[-0.035em] text-neutral-950">
                Confirmar entrega
              </h2>

              {scannerError && (
                <div className="mt-5 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                  {
                    scannerError
                  }
                </div>
              )}

              {deliveryResult ? (
                <div className="mt-6 rounded-[1.5rem] border border-emerald-200 bg-emerald-50 p-6">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-700">
                    Entrega registrada
                  </p>

                  <p className="mt-2 text-xl font-medium text-emerald-950">
                    {
                      deliveryResult
                        ?.order
                        ?.order_number ||
                      "Pedido entregado"
                    }
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-white/70 p-4">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-emerald-700/70">
                        Orden
                      </p>

                      <p className="mt-1 font-medium text-emerald-950">
                        {
                          deliveryResult
                            ?.order
                            ?.status ||
                          "COMPLETED"
                        }
                      </p>
                    </div>

                    <div className="rounded-xl bg-white/70 p-4">
                      <p className="text-[10px] uppercase tracking-[0.12em] text-emerald-700/70">
                        Retiro
                      </p>

                      <p className="mt-1 font-medium text-emerald-950">
                        {
                          deliveryResult
                            ?.order
                            ?.fulfillment_status ||
                          "DELIVERED"
                        }
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setDeliveryResult(
                        null
                      );
                      setScannerError(
                        ""
                      );
                    }}
                    className="mt-5 h-11 rounded-full border border-emerald-300 bg-white px-6 text-xs font-medium text-emerald-800"
                  >
                    Escanear otro pedido
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-6">
                    <label
                      htmlFor="pickup-token"
                      className="text-[10px] font-semibold uppercase tracking-[0.16em] text-neutral-400"
                    >
                      Código detectado
                    </label>

                    <textarea
                      id="pickup-token"
                      value={
                        manualToken
                      }
                      onChange={(
                        event
                      ) => {
                        setManualToken(
                          event
                            .target
                            .value
                        );

                        setDetectedToken(
                          ""
                        );
                      }}
                      placeholder="Escanea el QR o pega aquí el código de retiro"
                      rows={5}
                      className="mt-3 w-full resize-none rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-4 font-mono text-xs leading-6 text-neutral-700 outline-none transition focus:border-black"
                    />
                  </div>

                  {(detectedToken ||
                    manualToken) && (
                    <div className="mt-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                      <p className="text-xs font-medium text-neutral-800">
                        QR detectado
                      </p>

                      <p className="mt-1 text-[11px] leading-5 text-neutral-400">
                        Verifica que el cliente esté retirando físicamente el pedido antes de confirmar.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={
                      confirmingDelivery ||
                      !String(
                        detectedToken ||
                        manualToken ||
                        ""
                      ).trim()
                    }
                    onClick={
                      confirmDelivery
                    }
                    className="mt-6 h-12 w-full rounded-full bg-black px-6 text-sm font-medium text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {confirmingDelivery
                      ? "Confirmando entrega..."
                      : "Confirmar entrega"}
                  </button>

                  <p className="mt-4 text-center text-[11px] leading-5 text-neutral-400">
                    Al confirmar, el QR queda utilizado y la orden pasa a entregada.
                  </p>
                </>
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

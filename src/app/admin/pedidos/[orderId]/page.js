"use client";

import {
  useEffect,
  useState,
} from "react";

import Link from "next/link";
import {
  useParams,
} from "next/navigation";

import {
  getAdminOrderById,
} from "@/services/orderManagement.service";

import {
  approveAdminBankTransferProof,
  getAdminBankTransferProofFile,
  getAdminOrderPayment,
  rejectAdminBankTransferProof,
  uploadAdminBankTransferProof,
} from "@/services/adminOrderPayments.service";

import {
  getTaxDocumentPdfSource,
  queueTaxDocumentEmission,
} from "@/services/taxDocuments.service";

const money = (amount) =>
  new Intl.NumberFormat(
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
    Number(amount) || 0
  );

const quantity = (amount) =>
  new Intl.NumberFormat(
    "es-CL",
    {
      maximumFractionDigits:
        3,
    }
  ).format(
    Number(amount) || 0
  );

const dateTime = (value) =>
  value
    ? new Intl.DateTimeFormat(
        "es-CL",
        {
          dateStyle:
            "medium",
          timeStyle:
            "short",
          timeZone:
            "America/Santiago",
        }
      ).format(
        new Date(value)
      )
    : "—";

const LABELS = {
  WEB: "Online",
  STORE: "Showroom",
  PENDING: "Pendiente",
  CONFIRMED: "Confirmado",
  PROCESSING: "En proceso",
  COMPLETED: "Completado",
  CANCELLED: "Cancelado",
  PAID: "Pagado",
  AWAITING_CONFIRMATION:
    "Por confirmar",
  AUTHORIZED:
    "Autorizado",
  FAILED:
    "Fallido",
  REFUNDED:
    "Reembolsado",
  PREPARING:
    "Preparando",
  READY_FOR_PICKUP:
    "Listo para retiro",
  DELIVERED:
    "Entregado",
  BOLETA:
    "Boleta",
  FACTURA:
    "Factura",
  ACTIVE:
    "Activa",
  ISSUED:
    "Emitido",
  ACCEPTED:
    "Aceptado",
  APPROVED: "Aprobado",
  REJECTED:
    "Rechazado",
  ERROR:
    "Error",
};

const label = (value) =>
  LABELS[
    String(
      value || ""
    ).toUpperCase()
  ] ||
  value ||
  "—";

function CrmIcon({ name, className = "h-5 w-5" }) {
  const paths = {
    back: <><path d="m12 19-7-7 7-7M5 12h14"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5 9a8 8 0 0 1 13-4l2 3M4 16l2 3a8 8 0 0 0 13-4"/></>,
    wallet: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M21 10h-6v4h6"/></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></>,
    package: <><path d="m3 7 9-4 9 4v10l-9 4-9-4V7Zm0 0 9 5 9-5M12 12v9"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/></>,
    file: <><path d="M6 3h8l4 4v14H6zM14 3v5h4M9 13h6M9 17h6"/></>,
    warehouse: <><path d="m3 9 9-6 9 6v12H3zM7 21V11h10v10M7 15h10M7 18h10"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></>,
    eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    upload: <><path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/></>,
    store: <><path d="M3 10l2-6h14l2 6M4 10v11h16V10M9 21v-7h6v7M3 10h18"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
    list: <><path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/></>,
  };
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.file}</svg>;
}

function Status({ value }) {
  const key = String(value || "").toUpperCase();
  const tone = ["PAID", "ACCEPTED", "APPROVED", "COMPLETED", "DELIVERED", "CONFIRMED", "READY_FOR_PICKUP"].includes(key) ? "bg-emerald-50 text-emerald-700 border-emerald-200" : ["FAILED", "REJECTED", "ERROR", "CANCELLED"].includes(key) ? "bg-rose-50 text-rose-700 border-rose-200" : ["PENDING", "PROCESSING", "AWAITING_CONFIRMATION", "PREPARING"].includes(key) ? "bg-amber-50 text-amber-800 border-amber-200" : "bg-neutral-50 text-neutral-700 border-neutral-200";
  return <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${tone}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{label(value)}</span>;
}

function Metric({ title, value, icon, dark = false, status = false }) {
  return <div className={`min-w-0 rounded-2xl border p-4 ${dark ? "border-black bg-black text-white" : "border-neutral-200 bg-white text-neutral-950"}`}>
    <div className="flex items-center justify-between gap-2"><p className={`text-[10px] font-semibold uppercase tracking-wider ${dark ? "text-neutral-300" : "text-neutral-500"}`}>{title}</p><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${dark ? "bg-white/15" : "bg-neutral-100"}`}><CrmIcon name={icon}/></span></div>
    <div className="mt-3 break-words text-xl font-semibold tabular-nums">{status ? <Status value={value}/> : value}</div>
  </div>;
}

function Detail({
  title,
  value,
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium text-neutral-400">
        {title}
      </dt>

      <dd className="mt-1 break-words text-sm font-medium text-neutral-900">
        {value ?? "—"}
      </dd>
    </div>
  );
}

function Panel({
  title,
  children,
  icon = "file",
  action,
}) {
  return (
    <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-3 border-b border-neutral-100 pb-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100"><CrmIcon name={icon}/></span>
        <h2 className="min-w-0 flex-1 text-base font-semibold">{title}</h2>{action}
      </div>

      {children}
    </section>
  );
}

export default function AdminPedidoDetallePage() {
  const params =
    useParams();

  const orderId =
    String(
      params?.orderId ||
      ""
    );

  const [data, setData] =
    useState(null);

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(true);

  const [refresh, setRefresh] =
    useState(0);

  const [pdfLoading, setPdfLoading] =
    useState(false);

  const [pdfError, setPdfError] =
    useState("");

  const [dteActionLoading, setDteActionLoading] =
    useState(false);

  const [dteActionError, setDteActionError] =
    useState("");

  const [dteActionSuccess, setDteActionSuccess] =
    useState("");

  const [paymentReview, setPaymentReview] =
    useState(null);

  const [paymentActionError, setPaymentActionError] =
    useState("");

  const [paymentActionSuccess, setPaymentActionSuccess] =
    useState("");

  const [proofFile, setProofFile] =
    useState(null);

  const [proofBank, setProofBank] =
    useState("");

  const [proofReference, setProofReference] =
    useState("");

  const [proofTransferDate, setProofTransferDate] =
    useState("");

  const [uploadingProof, setUploadingProof] =
    useState(false);

  const [reviewingProofId, setReviewingProofId] =
    useState("");

  const [openingProofId, setOpeningProofId] =
    useState("");

  useEffect(
    () => {
      if (!orderId) {
        return;
      }

      const controller =
        new AbortController();

      let active =
        true;

      if (refresh === 0) {
        setLoading(true);
      }

      setError("");

      getAdminOrderById(
        orderId,
        {
          signal:
            controller.signal,
        }
      )
        .then(
          (result) => {
            if (active) {
              setData(
                result
              );
            }
          }
        )
        .catch(
          (loadError) => {
            if (
              active &&
              loadError?.name !==
                "AbortError"
            ) {
              setError(
                loadError?.message ||
                  "No fue posible cargar el pedido"
              );

              setData(
                null
              );
            }
          }
        )
        .finally(
          () => {
            if (active) {
              setLoading(
                false
              );
            }
          }
        );

      return () => {
        active =
          false;

        controller.abort();
      };
    },
    [
      orderId,
      refresh,
    ]
  );

  useEffect(
    () => {
      if (!orderId) {
        return;
      }

      const controller =
        new AbortController();

      let active =
        true;

      getAdminOrderPayment(
        orderId,
        {
          signal:
            controller.signal,
        }
      )
        .then(
          (result) => {
            if (active) {
              setPaymentReview(
                result?.data ||
                  null
              );
            }
          }
        )
        .catch(
          (paymentError) => {
            if (
              active &&
              paymentError?.name !==
                "AbortError"
            ) {
              setPaymentReview(
                null
              );

              if (
                paymentError?.status !==
                404
              ) {
                setPaymentActionError(
                  paymentError?.message ||
                    "No fue posible cargar los comprobantes del pago"
                );
              }
            }
          }
        );

      return () => {
        active = false;
        controller.abort();
      };
    },
    [
      orderId,
      refresh,
    ]
  );

  const order =
    data?.order;

  const items =
    Array.isArray(
      data?.items
    )
      ? data.items
      : [];

  const billing =
    data?.billing;

  const payment =
    paymentReview?.payment ||
    data?.payment;

  const paymentProofs =
    Array.isArray(
      paymentReview?.proofs
    )
      ? paymentReview.proofs
      : [];

  const isManualTransfer =
    String(
      payment?.payment_method_code ||
      ""
    )
      .trim()
      .toUpperCase() ===
      "MANUAL_BANK_TRANSFER" &&
    String(
      payment?.provider_code ||
      ""
    )
      .trim()
      .toUpperCase() ===
      "MANUAL_TRANSFER";

  const reservations =
    Array.isArray(
      data?.reservations
    )
      ? data.reservations
      : [];

  const document =
    data?.tax_document;

  const documentStatus =
    String(
      document?.status ||
      ""
    )
      .trim()
      .toUpperCase();

  const orderPaid =
    String(
      order?.payment_status ||
      ""
    )
      .trim()
      .toUpperCase() ===
    "PAID";

  const dteAccepted =
    documentStatus ===
    "ACCEPTED";

  const canQueueDte =
    Boolean(
      orderId &&
      orderPaid &&
      (
        !document ||
        [
          "PENDING",
          "ERROR",
          "REJECTED",
        ].includes(
          documentStatus
        )
      )
    );

  useEffect(
    () => {
      const documentStatus =
        String(
          document?.status ||
          ""
        ).toUpperCase();

      const shouldPoll =
        Boolean(document?.id) &&
        [
          "PENDING",
          "PROCESSING",
        ].includes(
          documentStatus
        );

      if (!shouldPoll) {
        return;
      }

      const interval =
        window.setInterval(
          () => {
            if (
              window.document.visibilityState ===
              "visible"
            ) {
              setRefresh(
                (
                  value
                ) =>
                  value +
                  1
              );
            }
          },
          5000
        );

      return () =>
        window.clearInterval(
          interval
        );
    },
    [
      document?.id,
      document?.status,
      document?.relbase_document_id,
    ]
  );

  const submitProof =
    async () => {
      if (
        !payment?.id ||
        !proofFile
      ) {
        setPaymentActionError(
          "Selecciona un comprobante antes de continuar."
        );
        return;
      }

      try {
        setPaymentActionError("");
        setPaymentActionSuccess("");
        setUploadingProof(true);

        await uploadAdminBankTransferProof(
          payment.id,
          {
            file:
              proofFile,
            submittedAmount:
              payment.amount ||
              order?.total ||
              null,
            submittedBank:
              proofBank,
            submittedReference:
              proofReference,
            transferDate:
              proofTransferDate,
          }
        );

        setProofFile(null);
        setProofBank("");
        setProofReference("");
        setProofTransferDate("");
        setPaymentActionSuccess(
          "Comprobante cargado y enviado a revisión."
        );
        setRefresh(
          (value) =>
            value + 1
        );
      } catch (proofError) {
        setPaymentActionError(
          proofError?.message ||
            "No fue posible cargar el comprobante"
        );
      } finally {
        setUploadingProof(false);
      }
    };

  const openProof =
    async (proof) => {
      const previewWindow =
        window.open(
          "about:blank",
          "_blank"
        );

      try {
        setOpeningProofId(
          proof.id
        );
        setPaymentActionError("");

        if (previewWindow) {
          previewWindow.opener =
            null;
          previewWindow.document.write(
            "<title>Cargando comprobante...</title><p style='font-family:system-ui;padding:24px'>Cargando comprobante…</p>"
          );
        }

        const blob =
          await getAdminBankTransferProofFile(
            proof.id
          );

        const url =
          URL.createObjectURL(
            blob
          );

        if (previewWindow) {
          previewWindow.location.href =
            url;
        } else {
          window.location.href =
            url;
        }

        window.setTimeout(
          () =>
            URL.revokeObjectURL(
              url
            ),
          120000
        );
      } catch (proofError) {
        if (previewWindow) {
          previewWindow.close();
        }

        setPaymentActionError(
          proofError?.message ||
            "No fue posible abrir el comprobante"
        );
      } finally {
        setOpeningProofId("");
      }
    };

  const approveProof =
    async (proof) => {
      if (
        !window.confirm(
          "¿Confirmas que la transferencia fue recibida y corresponde a este pedido?"
        )
      ) {
        return;
      }

      try {
        setReviewingProofId(
          proof.id
        );
        setPaymentActionError("");
        setPaymentActionSuccess("");

        await approveAdminBankTransferProof(
          proof.id,
          "Pago validado desde el detalle administrativo del pedido"
        );

        setPaymentActionSuccess(
          "Pago validado correctamente. El pedido quedó confirmado."
        );
        setRefresh(
          (value) =>
            value + 1
        );
      } catch (proofError) {
        setPaymentActionError(
          proofError?.message ||
            "No fue posible validar el pago"
        );
      } finally {
        setReviewingProofId("");
      }
    };

  const rejectProof =
    async (proof) => {
      const reason =
        window.prompt(
          "Indica el motivo del rechazo del comprobante:"
        );

      if (!reason?.trim()) {
        return;
      }

      try {
        setReviewingProofId(
          proof.id
        );
        setPaymentActionError("");
        setPaymentActionSuccess("");

        await rejectAdminBankTransferProof(
          proof.id,
          reason.trim(),
          "Comprobante rechazado desde el detalle administrativo del pedido"
        );

        setPaymentActionSuccess(
          "Comprobante rechazado. El cliente podrá presentar uno nuevo."
        );
        setRefresh(
          (value) =>
            value + 1
        );
      } catch (proofError) {
        setPaymentActionError(
          proofError?.message ||
            "No fue posible rechazar el comprobante"
        );
      } finally {
        setReviewingProofId("");
      }
    };

  const requestDteRecovery =
    async () => {
      if (
        !canQueueDte ||
        dteActionLoading
      ) {
        return;
      }

      try {
        setDteActionLoading(true);
        setDteActionError("");
        setDteActionSuccess("");

        const response =
          await queueTaxDocumentEmission(
            orderId
          );

        setDteActionSuccess(
          response?.message ||
            "El DTE fue enviado a la cola de emisión."
        );

        setRefresh(
          (value) =>
            value + 1
        );

        window.setTimeout(
          () =>
            setRefresh(
              (value) =>
                value + 1
            ),
          1500
        );

        window.setTimeout(
          () =>
            setRefresh(
              (value) =>
                value + 1
            ),
          4500
        );
      } catch (actionError) {
        setDteActionError(
          actionError?.message ||
            "No fue posible preparar o reintentar el documento tributario"
        );
      } finally {
        setDteActionLoading(false);
      }
    };

  const canOpenPdf =
    Boolean(
      document?.id &&
      document?.relbase_document_id
    );

  const openPdf =
    async () => {
      if (
        !document?.id
      ) {
        return;
      }

      const previewWindow =
        window.open(
          "about:blank",
          "_blank"
        );

      if (
        previewWindow
      ) {
        previewWindow.opener =
          null;
      }

      if (
        previewWindow
      ) {
        previewWindow.document.write(
          "<title>Cargando documento...</title><p style='font-family:system-ui;padding:24px'>Cargando documento tributario…</p>"
        );
      }

      try {
        setPdfError("");
        setPdfLoading(
          true
        );

        const source =
          await getTaxDocumentPdfSource(
            document.id
          );

        let url =
          "";

        let shouldRevokeUrl =
          false;

        if (
          source?.kind ===
            "blob" &&
          source?.blob
        ) {
          url =
            URL.createObjectURL(
              source.blob
            );

          shouldRevokeUrl =
            true;
        } else if (
          source?.kind ===
            "url" &&
          source?.url
        ) {
          url =
            source.url;
        } else {
          throw new Error(
            "No fue posible obtener una fuente válida para el documento tributario."
          );
        }

        if (
          previewWindow
        ) {
          previewWindow.location.href =
            url;
        } else {
          window.location.href =
            url;
        }

        if (
          shouldRevokeUrl
        ) {
          window.setTimeout(
            () =>
              URL.revokeObjectURL(
                url
              ),
            120000
          );
        }
      } catch (
        openError
      ) {
        if (
          previewWindow
        ) {
          previewWindow.close();
        }

        setPdfError(
          openError?.message ||
            "El PDF todavía no está disponible. Intenta nuevamente en unos segundos."
        );
      } finally {
        setPdfLoading(
          false
        );
      }
    };

  return (
    <main className="min-h-screen bg-[#f7f6f4] px-4 py-7 text-neutral-950 sm:px-7 lg:px-10">
      <div className="mx-auto max-w-[1600px] space-y-4">
        <header className="relative rounded-2xl border border-neutral-200 bg-white px-5 py-5 sm:px-6">
          <div className="absolute inset-x-0 top-0 h-1 rounded-t-2xl bg-gradient-to-r from-[#e45e59] via-[#ec4899] to-[#7625ff]" />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.2em] text-neutral-400">
                LAMINATI · DETALLE DE PEDIDO
              </p>

              <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight sm:text-3xl">
                {order?.order_number ||
                  "Pedido"}
              </h1>

              <p className="mt-1 text-sm text-neutral-500">
                {order ? <span className="inline-flex flex-wrap items-center gap-2"><span title={label(order.source)} className="inline-flex items-center gap-1.5 text-[#7625FF]"><CrmIcon name={order.source === "STORE" ? "store" : "globe"}/>{label(order.source)}</span><span>· {dateTime(order.created_at)}</span></span> : "Información del pedido"}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/admin/pedidos"
                title="Volver a pedidos" aria-label="Volver a pedidos" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-white border-neutral-200 text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40">
                    <CrmIcon name="back"/>
                  </Link>

              <Link
                href="/admin/pagos"
                title="Pagos y documentos" aria-label="Pagos y documentos" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-white border-neutral-200 text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40">
                    <CrmIcon name="card"/>
                  </Link>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  setRefresh(
                    (
                      value
                    ) =>
                      value +
                      1
                  )
                }
                title="Actualizar" aria-label="Actualizar" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-black text-white border-black disabled:cursor-not-allowed disabled:opacity-40">
                    <CrmIcon name="refresh"/>
                  </button>
            </div>
          </div>
        </header>

        {loading ? (
          <div
            role="status"
            className="rounded-2xl border border-neutral-200 bg-white p-10 text-center text-neutral-500"
          >
            Cargando detalle...
          </div>
        ) : null}

        {error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700"
          >
            {error}
          </div>
        ) : null}

        {pdfError ? (
          <div
            role="alert"
            className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-800"
          >
            {pdfError}
          </div>
        ) : null}

        {dteActionError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700"
          >
            {dteActionError}
          </div>
        ) : null}

        {dteActionSuccess ? (
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800"
          >
            {dteActionSuccess}
          </div>
        ) : null}

        {paymentActionError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700"
          >
            {paymentActionError}
          </div>
        ) : null}

        {paymentActionSuccess ? (
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800"
          >
            {paymentActionSuccess}
          </div>
        ) : null}

        {!loading &&
        order ? (
          <>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <Metric title="Total del pedido" value={money(order.total)} icon="wallet" dark />
              <Metric title="Estado del pedido" value={order.status} icon="package" status />
              <Metric title="Pago" value={order.payment_status} icon="card" status />
              <Metric title="Preparación / retiro" value={order.fulfillment_status} icon="warehouse" status />
            </div>

            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
            <Panel title="Productos y códigos de laminado" icon="package" action={<span className="text-xs text-neutral-500">{items.length} líneas</span>}>
              <div className="space-y-3">
                {items.map(
                  (
                    item
                  ) => (
                    <article
                      key={
                        item.id
                      }
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white p-3"
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-500"><CrmIcon name="package" className="h-6 w-6"/></div>
                        <div className="min-w-0">
                        <span className="inline-flex rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-xs font-semibold">
                          SKU:{" "}
                          {item.sku ||
                            item.reference_code ||
                            "Sin código"}
                        </span>

                        <h3 className="mt-2 break-words font-medium">
                          {
                            item.product_name
                          }
                        </h3>

                        <p className="mt-1 text-xs text-neutral-500">
                          {item.product_code
                            ? `Código interno: ${item.product_code} · `
                            : ""}
                          {item.finish
                            ? `Acabado: ${item.finish} · `
                            : ""}
                          {quantity(
                            item.quantity
                          )}{" "}
                          ×{" "}
                          {money(
                            item.unit_price
                          )}
                        </p>
                        </div>
                      </div>

                      <p className="font-semibold tabular-nums">
                        {money(
                          item.line_total
                        )}
                      </p>
                    </article>
                  )
                )}

                {items.length ===
                0 ? (
                  <p className="text-sm text-neutral-500">
                    No hay productos en este pedido.
                  </p>
                ) : null}
              </div>

            </Panel>
            <section className="rounded-2xl bg-black p-5 text-white">
              <div className="mb-4 flex items-center justify-between gap-2"><h2 className="text-base font-semibold">Resumen financiero</h2><CrmIcon name="wallet"/></div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm tabular-nums">
                <dt className="text-neutral-300">
                  Subtotal registrado
                </dt>

                <dd className="text-right">
                  {money(
                    order.subtotal
                  )}
                </dd>

                <dt className="text-neutral-300">
                  Descuentos
                </dt>

                <dd className="text-right">
                  {money(
                    order.discount_total
                  )}
                </dd>

                <dt className="text-neutral-300">
                  IVA registrado
                </dt>

                <dd className="text-right">
                  {money(
                    order.tax_total
                  )}
                </dd>

                <dt className="border-t border-white/20 pt-3 font-semibold">
                  Total
                </dt>

                <dd className="border-t border-white/20 pt-3 text-right text-xl font-semibold">
                  {money(
                    order.total
                  )}
                </dd>
              </dl>
              <p className="mt-3 text-xs text-neutral-400">Importes informados por el pedido (CLP).</p>
            </section>
            </div>

            <div className="grid items-start gap-4 xl:grid-cols-2">
              <Panel title="Cliente y facturación" icon="user">
                <div className="mb-4 flex items-center gap-3 rounded-xl bg-neutral-50 p-3"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-sm font-semibold text-white">{String(order.customer_name || "Cliente").trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</span><div className="min-w-0"><p className="break-words font-semibold">{order.customer_name || "Cliente"}</p><p className="text-xs text-neutral-500">{label(billing?.document_type)}</p></div></div>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Detail
                    title="Cliente"
                    value={
                      order.customer_name
                    }
                  />

                  <Detail
                    title="RUT"
                    value={
                      billing?.rut ||
                      order.customer_rut
                    }
                  />

                  <Detail
                    title="Correo"
                    value={
                      billing?.billing_email ||
                      order.email
                    }
                  />

                  <Detail
                    title="Documento"
                    value={label(
                      billing?.document_type
                    )}
                  />

                  <Detail
                    title="Razón social"
                    value={
                      billing?.legal_name
                    }
                  />

                  <Detail
                    title="Dirección"
                    value={[
                      billing?.address_line,
                      billing?.commune,
                      billing?.city,
                    ]
                      .filter(
                        Boolean
                      )
                      .join(
                        ", "
                      )}
                  />
                </dl>
              </Panel>

              <Panel title="Pago" icon="card" action={<Status value={payment?.status || order.payment_status}/>}>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Detail
                    title="Estado"
                    value={label(
                      payment?.status ||
                        order.payment_status
                    )}
                  />

                  <Detail
                    title="Medio"
                    value={
                      String(payment?.payment_method_name || payment?.payment_method_code || "").replace(/d,bito/gi, "débito")
                    }
                  />

                  <Detail
                    title="Proveedor"
                    value={
                      payment?.provider_name ||
                      payment?.provider_code
                    }
                  />

                  <Detail
                    title="Monto"
                    value={
                      payment
                        ? money(
                            payment.amount
                          )
                        : "Sin pago registrado"
                    }
                  />

                  <Detail
                    title="Confirmado"
                    value={dateTime(
                      payment?.confirmed_at
                    )}
                  />

                  <Detail
                    title="Referencia"
                    value={
                      payment?.external_reference ||
                      payment?.customer_reference
                    }
                  />
                </dl>

                {isManualTransfer && payment?.id ? (
                  <div className="mt-6 space-y-5 border-t border-neutral-100 pt-5">
                    <div>
                      <h3 className="text-sm font-semibold">
                        Comprobante de transferencia
                      </h3>
                      <p className="mt-1 text-xs text-neutral-500">
                        Puedes adjuntar el comprobante recibido por correo o WhatsApp y luego validar el pago desde este pedido.
                      </p>
                    </div>

                    {String(payment?.status || "").toUpperCase() !== "PAID" ? (
                      <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-4">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="sm:col-span-2">
                            <span className="mb-1.5 block text-xs font-semibold text-neutral-600">
                              Archivo
                            </span>
                            <input
                              type="file"
                              accept="application/pdf,image/jpeg,image/png,image/webp"
                              onChange={(event) =>
                                setProofFile(
                                  event.target.files?.[0] ||
                                    null
                                )
                              }
                              className="block w-full rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-black file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
                            />
                          </label>

                          <label>
                            <span className="mb-1.5 block text-xs font-semibold text-neutral-600">
                              Banco (opcional)
                            </span>
                            <input
                              type="text"
                              value={proofBank}
                              onChange={(event) =>
                                setProofBank(
                                  event.target.value
                                )
                              }
                              placeholder="Ej. Banco de Chile"
                              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-black"
                            />
                          </label>

                          <label>
                            <span className="mb-1.5 block text-xs font-semibold text-neutral-600">
                              Referencia (opcional)
                            </span>
                            <input
                              type="text"
                              value={proofReference}
                              onChange={(event) =>
                                setProofReference(
                                  event.target.value
                                )
                              }
                              placeholder="N° operación / referencia"
                              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-black"
                            />
                          </label>

                          <label>
                            <span className="mb-1.5 block text-xs font-semibold text-neutral-600">
                              Fecha transferencia (opcional)
                            </span>
                            <input
                              type="datetime-local"
                              value={proofTransferDate}
                              onChange={(event) =>
                                setProofTransferDate(
                                  event.target.value
                                )
                              }
                              className="h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm outline-none focus:border-black"
                            />
                          </label>

                          <div className="flex items-end">
                            <button
                              type="button"
                              onClick={() =>
                                void submitProof()
                              }
                              disabled={
                                !proofFile ||
                                uploadingProof
                              }
                              className="h-11 w-full rounded-xl bg-black px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              {uploadingProof
                                ? "Subiendo…"
                                : "Adjuntar comprobante"}
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    <div className="space-y-3">
                      {paymentProofs.map((proof) => {
                        const proofStatus =
                          String(
                            proof.status ||
                              "PENDING"
                          ).toUpperCase();

                        return (
                          <article
                            key={proof.id}
                            className="rounded-2xl border border-neutral-200 p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <p className="break-words text-sm font-semibold">
                                  {proof.original_filename ||
                                    "Comprobante"}
                                </p>
                                <p className="mt-1 text-xs text-neutral-500">
                                  Estado: {label(proofStatus)} · Subido: {dateTime(proof.submitted_at || proof.created_at)}
                                </p>
                                <p className="mt-1 text-xs text-neutral-500">
                                  {proof.submitted_amount
                                    ? `Monto: ${money(proof.submitted_amount)}`
                                    : `Monto pedido: ${money(payment.amount)}`}
                                  {proof.submitted_bank
                                    ? ` · Banco: ${proof.submitted_bank}`
                                    : ""}
                                  {proof.submitted_reference
                                    ? ` · Ref: ${proof.submitted_reference}`
                                    : ""}
                                </p>
                              </div>

                              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                                proofStatus === "APPROVED"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : proofStatus === "REJECTED"
                                    ? "bg-rose-100 text-rose-800"
                                    : "bg-amber-100 text-amber-800"
                              }`}>
                                {label(proofStatus)}
                              </span>
                            </div>

                            {proof.review_notes ? (
                              <p className="mt-3 rounded-xl bg-neutral-50 p-3 text-xs text-neutral-600">
                                Observación: {proof.review_notes}
                              </p>
                            ) : null}

                            <div className="mt-4 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void openProof(
                                    proof
                                  )
                                }
                                disabled={openingProofId === proof.id}
                                title="Ver comprobante" aria-label="Ver comprobante" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-white border-neutral-200 text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40">
                    <CrmIcon name="eye"/>
                  </button>

                              {proofStatus === "PENDING" ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void rejectProof(
                                        proof
                                      )
                                    }
                                    disabled={reviewingProofId === proof.id}
                                    title="Rechazar comprobante" aria-label="Rechazar comprobante" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-white border-rose-200 text-rose-700 disabled:cursor-not-allowed disabled:opacity-40">
                    <CrmIcon name="close"/>
                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      void approveProof(
                                        proof
                                      )
                                    }
                                    disabled={reviewingProofId === proof.id}
                                    title="Validar pago" aria-label="Validar pago" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-black text-white border-black disabled:cursor-not-allowed disabled:opacity-40">
                    <CrmIcon name="check"/>
                  </button>
                                </>
                              ) : null}
                            </div>
                          </article>
                        );
                      })}

                      {paymentProofs.length === 0 ? (
                        <p className="rounded-2xl border border-neutral-100 bg-neutral-50 p-4 text-sm text-neutral-500">
                          Todavía no hay comprobantes asociados a este pago.
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </Panel>

              <Panel title="Documento tributario" icon="file" action={<Status value={document?.status || "No preparado"}/>}>
                <div className="mb-4 rounded-xl bg-neutral-50 p-3"><p className="text-xs text-neutral-500">{label(document?.document_type || billing?.document_type)}</p><p className="mt-1 text-2xl font-semibold tabular-nums">{document?.folio != null ? `N° ${document.folio}` : "Sin folio"}</p></div>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <Detail
                    title="Tipo"
                    value={label(
                      document?.document_type ||
                        billing?.document_type
                    )}
                  />

                  <Detail
                    title="Estado"
                    value={label(
                      document?.status ||
                        "No preparado"
                    )}
                  />

                  <Detail
                    title="Folio"
                    value={
                      document?.folio
                    }
                  />

                  <Detail
                    title="Emisión"
                    value={dateTime(
                      document?.issued_at
                    )}
                  />

                  <Detail
                    title="Estado SII"
                    value={
                      document?.sii_status_name ||
                      document?.sii_status
                    }
                  />

                  <Detail
                    title="ID Relbase"
                    value={
                      document?.relbase_document_id
                    }
                  />
                </dl>

                <div className="mt-5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void openPdf()
                    }
                    disabled={
                      !canOpenPdf ||
                      pdfLoading
                    }
                    title="Ver / imprimir documento" aria-label="Ver / imprimir documento" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-black text-white border-black disabled:cursor-not-allowed disabled:opacity-40">
                    <CrmIcon name="eye"/>
                  </button>

                  {canQueueDte ? (
                    <button
                      type="button"
                      onClick={() =>
                        void requestDteRecovery()
                      }
                      disabled={
                        dteActionLoading
                      }
                      className="inline-flex h-11 items-center justify-center rounded-xl border border-neutral-900 bg-neutral-900 px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {dteActionLoading
                        ? "Procesando DTE…"
                        : !document
                          ? "Preparar y emitir DTE"
                          : "Reintentar emisión DTE"}
                    </button>
                  ) : null}

                  <Link
                    href="/admin/pagos"
                    title="Ver todos los documentos" aria-label="Ver todos los documentos" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border bg-white border-neutral-200 text-neutral-900 disabled:cursor-not-allowed disabled:opacity-40">
                    <CrmIcon name="list"/>
                  </Link>
                </div>

                {!document ? (
                  <p className="mt-4 text-xs text-amber-700">
                    {orderPaid
                      ? "El pedido está pagado, pero todavía no posee un documento tributario. Usa “Preparar y emitir DTE” para recuperarlo de forma segura."
                      : "El documento tributario se preparará cuando el pago quede confirmado."}
                  </p>
                ) : null}

                {document &&
                !dteAccepted &&
                orderPaid ? (
                  <p className="mt-2 text-xs text-amber-700">
                    El retiro permanecerá bloqueado hasta que el documento tributario quede ACCEPTED.
                  </p>
                ) : null}

                {document &&
                !document.relbase_document_id ? (
                  <p className="mt-4 text-xs text-neutral-500">
                    El documento está en proceso y aún no posee un ID Relbase disponible para abrir el PDF.
                  </p>
                ) : null}
              </Panel>

              <Panel title="Inventario y reservas" icon="warehouse" action={<span className="text-xs text-neutral-500">{reservations.length} reservas</span>}>
                <div className="space-y-3">
                  {reservations.map(
                    (
                      reservation
                    ) => (
                      <div
                        key={
                          reservation.id
                        }
                        className="rounded-xl border border-neutral-100 p-4 text-sm"
                      >
                        <span className="font-semibold">
                          {label(
                            reservation.status
                          )}
                        </span>

                        <p className="mt-1 text-neutral-500">
                          Cantidad:{" "}
                          {quantity(
                            reservation.quantity
                          )}{" "}
                          · Bodega:{" "}
                          {reservation.warehouse_name ||
                            reservation.relbase_warehouse_id ||
                            "—"}
                        </p>
                      </div>
                    )
                  )}

                  {reservations.length ===
                  0 ? (
                    <p className="text-sm text-neutral-500">
                      Sin reservas asociadas.
                    </p>
                  ) : null}
                </div>
              </Panel>
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}

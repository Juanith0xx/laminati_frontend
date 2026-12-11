"use client";

export default function TaxDocumentPdfModal({
  preview,
  url,
  onClose,
  crm = false,
}) {
  if (!preview || !url) {
    return null;
  }

  const documentType =
    String(
      preview.documentType ||
        ""
    )
      .trim()
      .toUpperCase();

  const isFactura =
    documentType ===
    "FACTURA";

  const normalizedStatus =
    String(
      preview.status ||
        ""
    )
      .trim()
      .toUpperCase();

  const statusLabel =
    normalizedStatus ===
      "ACCEPTED" ||
    String(
      preview.siiStatus ||
        ""
    )
      .trim()
      .toLowerCase() ===
      "aceptado"
      ? "Aceptada"
      : "Emitida";

  const filename = `${
    isFactura
      ? "factura"
      : "boleta"
  }-${
    preview.folio ||
    preview.orderNumber ||
    "laminati"
  }.pdf`;

  return (
    <div className="fixed inset-0 z-[160] bg-black/55 p-2 backdrop-blur-sm sm:p-4 lg:p-6">
      <div className="mx-auto flex h-full max-w-[1450px] flex-col overflow-hidden rounded-[1.75rem] bg-[#f5f4f1] shadow-2xl sm:rounded-[2rem]">
        <div className="shrink-0 border-b border-black/5 bg-white px-5 py-5 sm:px-7 sm:py-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-neutral-400">
                Laminati · Documento tributario
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-medium tracking-[-0.04em] text-neutral-950 sm:text-3xl">
                  {isFactura
                    ? "Factura electrónica"
                    : "Boleta electrónica"}
                </h2>

                <span className={`rounded-full border px-3 py-1 text-[9px] font-semibold uppercase tracking-[0.1em] ${crm && statusLabel !== "Aceptada" ? "border-neutral-200 bg-neutral-50 text-neutral-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
                  {statusLabel}
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-neutral-500">
                {preview.folio ? (
                  <span>
                    Folio{" "}
                    <strong className="font-semibold text-neutral-800">
                      N.º {preview.folio}
                    </strong>
                  </span>
                ) : null}

                {preview.orderNumber ? (
                  <span>
                    Pedido{" "}
                    <strong className="font-semibold text-neutral-800">
                      {preview.orderNumber}
                    </strong>
                  </span>
                ) : null}

                {preview.siiStatus ? (
                  <span>
                    SII{" "}
                    <strong className="font-semibold text-neutral-800">
                      {preview.siiStatus}
                    </strong>
                  </span>
                ) : null}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <a
                href={url}
                download={filename}
                className={`flex h-11 items-center justify-center gap-2 ${crm ? "rounded-xl bg-black !text-white px-4" : "rounded-full border border-black/10 bg-white px-5 text-neutral-700"} text-xs font-medium transition hover:opacity-90`}
              >
                {crm && <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5"><path d="M12 3v12m-5-5 5 5 5-5M4 21h16" /></svg>}
                Descargar PDF
              </a>

              <button
                type="button"
                onClick={onClose}
                className={`flex h-11 items-center justify-center ${crm ? "w-11 rounded-xl border border-neutral-200 bg-white text-black" : "rounded-full bg-black px-6 text-white"} text-xs font-medium transition hover:opacity-80`}
                title="Cerrar visor"
                aria-label="Cerrar visor"
              >
                {crm ? <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5"><path d="m6 6 12 12M18 6 6 18" /></svg> : "Cerrar"}
              </button>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 p-3 sm:p-4 lg:p-5">
          <div className="h-full overflow-hidden rounded-[1.35rem] border border-black/5 bg-white shadow-sm">
            <iframe
              src={`${url}#toolbar=1&navpanes=0&scrollbar=1&view=FitH`}
              title={`${
                isFactura
                  ? "Factura"
                  : "Boleta"
              } ${
                preview.folio ||
                ""
              }`}
              className="h-full min-h-[520px] w-full border-0 bg-neutral-100"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

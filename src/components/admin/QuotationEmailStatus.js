import styles from "./QuotationEmailStatus.module.css";

const titles = {
  sending: "Enviando cotización…",
  sent: "Cotización enviada",
  partial: "Envío parcial",
  failed: "No se pudo enviar",
  unknown: "No se pudo confirmar el envío",
};

export default function QuotationEmailStatus({ status, quoteNumber, onClose, onRetry }) {
  const { state, recipients, message, canRetry } = status;
  const pending = state === "sending";
  const successful = state === "sent";

  return (
    <div className="fixed inset-0 z-[165] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <section role="dialog" aria-modal="true" aria-labelledby="quotation-email-status-title" className="max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-[1.5rem] bg-white text-center shadow-2xl">
        <div aria-hidden="true" className="h-1 bg-gradient-to-r from-pink-500 to-violet-600" />
        <div className="p-6">
          <div aria-hidden="true" className={`relative mx-auto grid size-14 place-items-center rounded-full ${
            pending ? "bg-neutral-100 text-black" : successful ? "bg-emerald-50 text-emerald-700" : state === "failed" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-800"
          }`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-6">
              {pending ? <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></> : successful ? <path d="m5 12 4 4L19 6" /> : <path d="M12 5v9m0 4h.01" />}
            </svg>
          </div>
          <div role="status" aria-atomic="true">
            <h2 id="quotation-email-status-title" className="mt-4 text-xl font-semibold text-neutral-950">{titles[state]}</h2>
            <p className="mt-1 text-sm text-neutral-600">{quoteNumber}</p>
            {!!recipients.length && <p className="mt-2 break-words text-xs text-neutral-600">{recipients.join(", ")}</p>}
            {message && <p className="mt-3 text-sm text-neutral-700">{message}</p>}
          </div>
          {pending && (
            <div role="progressbar" aria-label="Envío de correo en curso" className="mx-auto mt-5 h-1.5 w-full max-w-52 overflow-hidden rounded-full bg-neutral-200">
              <div className={`${styles.segment} h-full rounded-full bg-linear-to-r from-pink-500 to-violet-600`} />
            </div>
          )}
          {!pending && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" autoFocus onClick={onClose} className={`min-h-11 rounded-xl px-5 text-sm! font-medium! ${canRetry ? "border border-neutral-200 text-neutral-800" : "bg-black text-white"}`}>
                {successful || state === "partial" ? "Listo" : "Cerrar"}
              </button>
              {canRetry && <button type="button" onClick={onRetry} className="min-h-11 rounded-xl bg-black px-5 text-sm! font-medium! text-white">Reintentar</button>}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

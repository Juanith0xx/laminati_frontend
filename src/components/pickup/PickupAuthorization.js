"use client";

import { formatChileanRut, validateChileanRut } from "@/utils/rut";

const choices = [
  ["SELF", "Yo mismo", "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5v2"],
  ["THIRD_PARTY", "Otra persona", "M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM1 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 4a4 4 0 0 1 0 8m1 2a6 6 0 0 1 6 6"],
  ["CARRIER", "Transportista", "M2 17V5h13v12H8m7-9h4l3 5v4h-1M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm13 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z"],
];

export function pickupError(value) {
  if (value.kind === "SELF") return "";
  if ((value.full_name?.trim().length || 0) < 3) return "Indica el nombre completo de quien retira.";
  if (!/^[\d.\s-]+[\dkK]$/.test(value.rut?.trim() || "") || !validateChileanRut(value.rut))
    return "Revisa el RUT de la persona autorizada.";
  if (!/^\+?\d{8,15}$/.test(value.phone?.replace(/[\s()-]/g, "") || ""))
    return "Ingresa un teléfono válido para el retiro.";
  if (value.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.email.trim()))
    return "Revisa el correo de la persona autorizada.";
  return "";
}

export function RecipientCard({ recipient, buyer }) {
  if (!recipient) return null;
  const self = recipient.kind === "SELF";
  return (
    <div className="my-4 rounded-2xl border border-violet-400/40 bg-violet-50 p-4 text-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
        {self ? "Retiro personal" : recipient.kind === "CARRIER" ? "Transportista autorizado" : "Tercero autorizado"}
      </p>
      <p className="mt-2 break-words text-lg font-semibold text-neutral-950">{recipient.full_name || buyer}</p>
      {recipient.rut && <p className="mt-1 text-neutral-700">RUT {recipient.rut}</p>}
      {recipient.phone && <p className="text-neutral-700">Teléfono {recipient.phone}</p>}
      {recipient.verified_at && <p className="mt-2 text-xs text-violet-700">Identidad y entrega verificadas</p>}
    </div>
  );
}

export default function PickupAuthorization({ value, onChange, showroom = false, disabled }) {
  const self = value.kind === "SELF";
  const immediate = showroom && self && !value.later;
  const update = (key, next) => onChange({ ...value, [key]: next });
  return (
    <fieldset disabled={disabled} className="my-5 @container min-w-0 rounded-2xl border border-neutral-200 p-4">
      <legend className="px-2 text-base font-semibold text-neutral-950">¿Quién retirará el pedido?</legend>
      <div className="grid gap-2 @[480px]:grid-cols-3">
        {choices.map(([kind, label, icon]) => (
          <label key={kind} className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-medium focus-within:ring-2 focus-within:ring-violet-400 ${kind === value.kind ? "border-violet-500 bg-violet-50 text-violet-700" : "border-neutral-200 text-neutral-700"}`}>
            <svg aria-hidden="true" width="21" height="21" className="shrink-0" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" fill="none"><path d={icon}/></svg>
            <span className="flex-1">{showroom && kind === "SELF" ? "Comprador" : label}</span>
            <input className="accent-violet-600" type="radio" name="pickup-kind" checked={kind === value.kind}
              onChange={() => onChange({ kind })}/>
          </label>
        ))}
      </div>
      {showroom && self && (
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!value.later} onChange={event => update("later", event.target.checked)} className="accent-violet-600"/>
          Retira más tarde con QR
        </label>
      )}
      {!self && (
        <>
          <p className="mt-5 font-semibold">{value.kind === "CARRIER" ? "Datos del conductor" : "Persona autorizada"}</p>
          <div className="mt-3 grid gap-3 @[400px]:grid-cols-2">
            {[
              ["full_name", "Nombre completo", "text", 150],
              ["rut", "RUT", "text", 16],
              ["phone", "Teléfono", "tel", 24],
              ["email", "Correo electrónico (opcional)", "email", 254],
            ].map(([key, label, type, maxLength]) => (
              <label key={key} className="min-w-0 text-xs font-medium text-neutral-700">
                {label}
                <input type={type} autoComplete="off" maxLength={maxLength} value={value[key] || ""}
                  aria-required={key !== "email"}
                  onChange={event => update(key, event.target.value)}
                  onBlur={key === "rut" && /^[0-9. -]+[0-9kK]$/.test(value.rut || "") ? () => update(key, formatChileanRut(value.rut)) : undefined}
                  className="mt-1 block h-11 w-full rounded-xl border border-neutral-200 bg-white px-3 text-sm text-neutral-950 outline-none focus:border-violet-500"/>
              </label>
            ))}
          </div>
        </>
      )}
      <p className="mt-4 text-xs leading-5 text-neutral-600">
        {immediate ? "La venta se registrará como entregada al cobrar." :
          "Enviaremos el QR al comprador cuando el pedido esté listo. Quien retire debe presentar el QR y su cédula."}
      </p>
    </fieldset>
  );
}

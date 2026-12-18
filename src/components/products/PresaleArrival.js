import PresaleCountdown from "./PresaleCountdown";

const arrivalFormat = new Intl.DateTimeFormat("es-CL", {
  day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
});

export default function PresaleArrival({ estimatedArrival }) {
  const arrival = estimatedArrival ? new Date(`${estimatedArrival}T00:00:00Z`) : null;
  const hasArrival = arrival && Number.isFinite(arrival.getTime());

  return (
    <div className="mt-3 inline-flex max-w-full flex-col gap-1.5">
      <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 px-2.5 py-2">
        <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${
          hasArrival ? "bg-black text-white" : "bg-neutral-200 text-neutral-600"
        }`}>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-4">
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path strokeLinecap="round" d="M7 3v4m10-4v4M3 10h18" />
          </svg>
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-medium leading-tight text-neutral-600">Preventa · Llegada estimada</p>
          {hasArrival ? (
            <time dateTime={estimatedArrival} className="mt-0.5 block text-sm font-semibold leading-tight text-neutral-950">{arrivalFormat.format(arrival)}</time>
          ) : <p className="mt-0.5 text-xs font-medium text-neutral-600">Fecha por confirmar</p>}
        </div>
      </div>
      {hasArrival && <PresaleCountdown date={estimatedArrival} />}
    </div>
  );
}

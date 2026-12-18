"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./PresaleCountdown.module.css";

const chileDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Santiago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

function startOfArrivalDay(date) {
  const utcDay = Date.parse(`${date}T00:00:00Z`);
  const day = 86_400_000;
  let left = utcDay - day;
  let right = utcDay + day;

  // Find the first instant on the arrival date, including days that skip midnight.
  while (left < right) {
    const middle = Math.floor((left + right) / 2);
    if (chileDate.format(middle) < date) left = middle + 1;
    else right = middle;
  }
  return left;
}

const segmentsByDigit = [
  "abcdef", "bc", "abdeg", "abcdg", "bcfg",
  "acdfg", "acdefg", "abc", "abcdefg", "abcdfg",
];

function DigitalDigits({ value }) {
  return (
    <span className="flex h-4 items-center justify-center gap-0.5">
      {value.split("").map((digit, index) => (
        <span key={index} className={styles.digit}>
          {Array.from("abcdefg", (segment) => (
            <span
              key={segment}
              className={[
                styles.segment,
                styles[segment],
                styles["adg".includes(segment) ? "horizontal" : "vertical"],
                (segmentsByDigit[digit] || "g").includes(segment) ? styles.lit : "",
              ].join(" ")}
            />
          ))}
        </span>
      ))}
    </span>
  );
}

export default function PresaleCountdown({ date }) {
  const deadline = useMemo(() => startOfArrivalDay(date), [date]);
  const [remainingSeconds, setRemainingSeconds] = useState(null);

  useEffect(() => {
    let timer;
    const tick = () => {
      const remainingMs = Math.max(0, deadline - Date.now());
      setRemainingSeconds(Math.ceil(remainingMs / 1_000));
      if (remainingMs > 0) {
        timer = window.setTimeout(tick, remainingMs % 1_000 || 1_000);
      }
    };

    tick();
    return () => window.clearTimeout(timer);
  }, [deadline]);

  if (remainingSeconds === 0) {
    return <p className="mt-1 text-xs text-neutral-600">Fecha estimada alcanzada</p>;
  }

  const seconds = remainingSeconds ?? 0;
  const units = [
    [Math.floor(seconds / 86_400), "Días", "días"],
    [Math.floor(seconds / 3_600) % 24, "Horas", "horas"],
    [Math.floor(seconds / 60) % 60, "Min", "minutos"],
    [seconds % 60, "Seg", "segundos"],
  ];

  return (
    <div
      className="grid min-h-11 w-full grid-cols-4 divide-x divide-white/15 rounded-xl bg-black px-2 py-2 text-white"
      role="group"
      aria-label={remainingSeconds === null ? "Calculando tiempo restante" : units.map(([value, , label]) => `${value} ${label}`).join(", ")}
    >
      {units.map(([value, shorthand]) => (
        <div key={shorthand} aria-hidden="true" className="flex min-w-0 flex-col items-center justify-center gap-1 px-1">
          <DigitalDigits value={remainingSeconds === null ? "--" : String(value).padStart(2, "0")} />
          <span className="text-[8px] font-medium uppercase leading-none text-neutral-300">{shorthand}</span>
        </div>
      ))}
    </div>
  );
}

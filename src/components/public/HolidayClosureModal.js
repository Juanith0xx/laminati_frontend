"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const STORAGE_KEY =
  "laminati-holiday-closure-2026-12-24-31";

const START_AT =
  "2026-12-21T00:00:00-03:00";

const END_AT =
  "2027-01-04T00:00:00-03:00";

export default function HolidayClosureModal() {
  const [open, setOpen] =
    useState(false);

  const closeModal = () => {
    setOpen(false);
  };

  const handleAccept = () => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        "accepted"
      );
    } catch {
      // El aviso igualmente puede cerrarse aunque localStorage no esté disponible.
    }

    setOpen(false);
  };

  useEffect(() => {
    const now =
      new Date();

    const start =
      new Date(START_AT);

    const end =
      new Date(END_AT);

    if (
      now < start ||
      now >= end
    ) {
      return;
    }

    let accepted = false;

    try {
      accepted =
        window.localStorage.getItem(
          STORAGE_KEY
        ) === "accepted";
    } catch {
      accepted = false;
    }

    if (!accepted) {
      setOpen(true);
    }
  }, []);

  useEffect(() => {
    if (!open) {
      return undefined;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow =
      "hidden";

    const handleKeyDown = (
      event
    ) => {
      if (
        event.key ===
        "Escape"
      ) {
        closeModal();
      }
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/55 px-4 py-8 backdrop-blur-[2px]"
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          closeModal();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="holiday-notice-title"
        aria-describedby="holiday-notice-description"
        className="relative max-h-[calc(100dvh-4rem)] w-full max-w-[560px] overflow-y-auto rounded-[28px] bg-white shadow-[0_28px_90px_rgba(0,0,0,0.28)]"
      >
        <div className="h-[6px] w-full bg-gradient-to-r from-[#b77a3f] via-[#efc08d] to-[#b77a3f]" />

        <button
          type="button"
          onClick={closeModal}
          aria-label="Cerrar aviso"
          className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full bg-neutral-100 text-2xl font-light leading-none text-neutral-700 transition hover:bg-neutral-200"
        >
          ×
        </button>

        <div className="px-7 pb-8 pt-8 sm:px-10 sm:pb-10">
          <div className="flex items-center justify-center">
            <Image
              width={883}
              height={282}
              sizes="138px"
              src="/images/logo-laminati-world.png"
              alt="Laminati World"
              className="h-11 w-auto max-w-[220px] object-contain"
            />
          </div>

          <h2
            id="holiday-notice-title"
            className="mt-8 text-center text-[32px] font-semibold leading-[1.08] tracking-[-0.04em] text-neutral-950 sm:text-[38px]"
          >
            Aviso importante
          </h2>

          <div className="mx-auto mt-5 h-[3px] w-20 rounded-full bg-[#c99662]" />

          <div
            id="holiday-notice-description"
            className="mt-7 text-[15px] leading-7 text-neutral-700 sm:text-[16px]"
          >
            <p>
              Informamos a nuestros clientes que el{" "}
              <strong className="font-semibold text-neutral-950">
                jueves 24 y jueves 31 de diciembre
              </strong>{" "}
              permaneceremos cerrados y no habrá atención.
            </p>

            <p className="mt-5">
              Retomaremos nuestra atención habitual el{" "}
              <strong className="font-semibold text-neutral-950">
                lunes 4 de enero.
              </strong>
            </p>

            <p className="mt-6 italic text-neutral-500">
              Gracias por su
              comprensión.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAccept}
            className="mt-8 flex w-full items-center justify-center rounded-2xl bg-black px-6 py-4 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Entendido
          </button>
        </div>
      </section>
    </div>
  );
}

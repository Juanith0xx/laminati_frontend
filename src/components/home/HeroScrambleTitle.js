"use client";

import {
  useEffect,
  useState,
} from "react";

const FINAL_LINE_ONE =
  "Materiales que";

const FINAL_LINE_TWO =
  "transforman.";

const TOTAL_DURATION_MS =
  5000;

const STEP_MS =
  140;

function isLockedCharacter(
  char
) {
  return (
    char === " " ||
    char === "." ||
    char === "," ||
    char === "-" ||
    char === "|" ||
    char === "/"
  );
}

function shuffleArray(
  values
) {
  const result = [
    ...values,
  ];

  for (
    let index =
      result.length -
      1;
    index > 0;
    index -= 1
  ) {
    const swapIndex =
      Math.floor(
        Math.random() *
          (
            index +
            1
          )
      );

    [
      result[index],
      result[swapIndex],
    ] = [
      result[swapIndex],
      result[index],
    ];
  }

  return result;
}

function createScrambledState(
  target
) {
  const chars =
    target.split("");

  const movableIndexes =
    chars
      .map(
        (
          char,
          index
        ) => ({
          char,
          index,
        })
      )
      .filter(
        (
          item
        ) =>
          !isLockedCharacter(
            item.char
          )
      )
      .map(
        (
          item
        ) =>
          item.index
      );

  const shuffledLetters =
    shuffleArray(
      movableIndexes.map(
        (
          index
        ) =>
          chars[index]
      )
    );

  const scrambled =
    [...chars];

  movableIndexes.forEach(
    (
      index,
      position
    ) => {
      scrambled[index] =
        shuffledLetters[
          position
        ];
    }
  );

  return scrambled;
}

function advanceTowardTarget(
  current,
  target
) {
  const next =
    [...current];

  const targetChars =
    target.split("");

  const wrongIndexes =
    targetChars
      .map(
        (
          char,
          index
        ) =>
          (
            !isLockedCharacter(
              char
            ) &&
            next[index] !==
              char
          )
            ? index
            : null
      )
      .filter(
        (
          index
        ) =>
          index !==
          null
      );

  if (
    wrongIndexes.length ===
    0
  ) {
    return {
      next:
        targetChars,
      done:
        true,
    };
  }

  const targetIndex =
    wrongIndexes[
      Math.floor(
        Math.random() *
          wrongIndexes.length
      )
    ];

  const wantedChar =
    targetChars[
      targetIndex
    ];

  const sourceIndex =
    wrongIndexes.find(
      (
        index
      ) =>
        index !==
          targetIndex &&
        next[index] ===
          wantedChar
    );

  if (
    sourceIndex !==
    undefined
  ) {
    [
      next[targetIndex],
      next[sourceIndex],
    ] = [
      next[sourceIndex],
      next[targetIndex],
    ];
  } else {
    next[targetIndex] =
      wantedChar;
  }

  return {
    next,
    done:
      next.join("") ===
      target,
  };
}

function useOrderedScramble(
  target,
  delayMs = 0
) {
  const [
    value,
    setValue,
  ] =
    useState(
      target
    );

  const [
    reducedMotion,
    setReducedMotion,
  ] =
    useState(false);

  useEffect(() => {
    if (
      typeof window ===
      "undefined"
    ) {
      return undefined;
    }

    const media =
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      );

    const sync =
      () => {
        setReducedMotion(
          media.matches
        );
      };

    sync();

    media.addEventListener?.(
      "change",
      sync
    );

    return () => {
      media.removeEventListener?.(
        "change",
        sync
      );
    };
  }, []);

  useEffect(() => {
    if (
      reducedMotion
    ) {
      setValue(
        target
      );

      return undefined;
    }

    let current =
      createScrambledState(
        target
      );

    let intervalId;
    let finishTimeoutId;

    const startTimeoutId =
      window.setTimeout(
        () => {
          setValue(
            current.join("")
          );

          intervalId =
            window.setInterval(
              () => {
                const result =
                  advanceTowardTarget(
                    current,
                    target
                  );

                current =
                  result.next;

                setValue(
                  current.join("")
                );

                if (
                  result.done
                ) {
                  window.clearInterval(
                    intervalId
                  );
                }
              },
              STEP_MS
            );

          finishTimeoutId =
            window.setTimeout(
              () => {
                if (
                  intervalId
                ) {
                  window.clearInterval(
                    intervalId
                  );
                }

                setValue(
                  target
                );
              },
              TOTAL_DURATION_MS
            );
        },
        delayMs
      );

    return () => {
      window.clearTimeout(
        startTimeoutId
      );

      if (
        intervalId
      ) {
        window.clearInterval(
          intervalId
        );
      }

      if (
        finishTimeoutId
      ) {
        window.clearTimeout(
          finishTimeoutId
        );
      }
    };
  }, [
    target,
    delayMs,
    reducedMotion,
  ]);

  return value;
}

export default function HeroScrambleTitle() {
  const lineOne =
    useOrderedScramble(
      FINAL_LINE_ONE,
      0
    );

  const lineTwo =
    useOrderedScramble(
      FINAL_LINE_TWO,
      180
    );

  return (
    <h1
      className="text-[clamp(3rem,5.5vw,5.2rem)] font-semibold leading-[0.92] tracking-[-0.045em] text-neutral-950"
      aria-label="Materiales que transforman."
    >
      <span
        aria-hidden="true"
        className="block min-h-[1em]"
      >
        {lineOne}
      </span>

      <span
        aria-hidden="true"
        className="block min-h-[1em] text-neutral-600"
      >
        {lineTwo}
      </span>
    </h1>
  );
}

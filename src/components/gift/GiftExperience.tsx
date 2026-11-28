"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import type { FamilyCard } from "@/lib/types";
import { CardActions } from "./CardActions";
import { FitToWidth } from "./FitToWidth";
import { GiftBox } from "./GiftBox";
import { GiftMessage } from "./GiftMessage";
import { CARD_WIDTH, RegistrationCard } from "./RegistrationCard";

type Phase = "closed" | "opening" | "revealed";

function detectLiteMode(): boolean {
  const reducedMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const memory = (navigator as Navigator & { deviceMemory?: number })
    .deviceMemory;
  const lowMemory = typeof memory === "number" && memory <= 1;
  return reducedMotion || lowMemory;
}

export function GiftExperience({ card }: { card: FamilyCard }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [lite, setLite] = useState(false);
  const timerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    setLite(detectLiteMode());
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase === "revealed") {
      window.scrollTo({ top: 0 });
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  function reveal() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setPhase("revealed");
  }

  function openGift() {
    if (phase !== "closed") return;
    if (lite) {
      reveal();
      return;
    }
    setPhase("opening");
    timerRef.current = window.setTimeout(reveal, 1700);
  }

  if (phase !== "revealed") {
    return (
      <div className="flex flex-col items-center py-6 text-center text-ivory-50">
        <p className="text-sm font-semibold uppercase tracking-widest text-gold-300">
          Registration saved
        </p>
        <h1 className="mt-2 font-display text-4xl font-bold uppercase leading-tight">
          You are registered!
        </h1>
        <p className="mt-2 max-w-sm text-ivory-200">
          A gift is waiting for you. Tap the button to open it.
        </p>

        <div className="mt-6 w-full overflow-hidden">
          <GiftBox open={phase === "opening"} />
        </div>

        <Button
          onClick={openGift}
          disabled={phase === "opening"}
          className="mt-4 w-full max-w-xs"
        >
          <span aria-hidden="true">🎁&nbsp;</span>Open Your Gift!
        </Button>

        <p
          role="status"
          aria-live="polite"
          className="mt-2 min-h-6 text-sm text-ivory-200"
        >
          {phase === "opening" ? "Opening your gift…" : ""}
        </p>

        <button
          type="button"
          onClick={reveal}
          className="mt-2 min-h-11 px-4 text-sm font-medium text-ivory-200 underline"
        >
          Skip animation and show my card
        </button>
      </div>
    );
  }

  return (
    <div className="reveal-in space-y-6">
      <GiftMessage headingRef={headingRef} />

      <FitToWidth designWidth={CARD_WIDTH}>
        <RegistrationCard ref={cardRef} card={card} />
      </FitToWidth>

      <CardActions card={card} cardRef={cardRef} />

      <p className="text-center text-sm text-ivory-200">
        <Link href="/" className="underline">
          Back to homepage
        </Link>
      </p>
    </div>
  );
}

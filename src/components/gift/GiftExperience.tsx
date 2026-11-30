"use client";

import { formatName } from "@/lib/names";
import "./gift.css";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { CONTACTS, EVENT } from "@/lib/constants";
import type { FamilyCard } from "@/lib/types";
import { UiIcon, type UiIconName } from "./art";
import {
  FollowUs,
  SpreadTheWord,
  YourCardActions,
  useCardActions,
} from "./CardActions";
import { FitToWidth } from "./FitToWidth";
import { GiftBox } from "./GiftBox";
import { GiftMessage } from "./GiftMessage";
import { CARD_WIDTH, RegistrationCard } from "./RegistrationCard";

type Phase = "closed" | "opening" | "revealed";
type SnowStyle = CSSProperties & Record<`--${string}`, string>;

const OPEN_DURATION_MS = 3000;

const SNOW: SnowStyle[] = [
  { "--l": "6%", "--s": "4px", "--o": "0.7", "--t": "11s", "--d": "0s", "--dx": "20px" },
  { "--l": "14%", "--s": "3px", "--o": "0.5", "--t": "14s", "--d": "2s", "--dx": "-16px" },
  { "--l": "23%", "--s": "5px", "--o": "0.6", "--t": "12s", "--d": "5s", "--dx": "24px" },
  { "--l": "33%", "--s": "3px", "--o": "0.5", "--t": "15s", "--d": "1s", "--dx": "-20px" },
  { "--l": "42%", "--s": "4px", "--o": "0.7", "--t": "10s", "--d": "7s", "--dx": "18px" },
  { "--l": "52%", "--s": "3px", "--o": "0.45", "--t": "13s", "--d": "3s", "--dx": "-14px" },
  { "--l": "61%", "--s": "5px", "--o": "0.6", "--t": "12s", "--d": "8s", "--dx": "22px" },
  { "--l": "70%", "--s": "3px", "--o": "0.55", "--t": "16s", "--d": "4s", "--dx": "-18px" },
  { "--l": "79%", "--s": "4px", "--o": "0.7", "--t": "11s", "--d": "6s", "--dx": "16px" },
  { "--l": "88%", "--s": "3px", "--o": "0.5", "--t": "14s", "--d": "0.5s", "--dx": "-22px" },
  { "--l": "95%", "--s": "4px", "--o": "0.6", "--t": "13s", "--d": "9s", "--dx": "-12px" },
  { "--l": "48%", "--s": "2px", "--o": "0.5", "--t": "17s", "--d": "10s", "--dx": "12px" },
];

function detectLiteMode(): boolean {
  const reducedMotion =
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  const memory = (navigator as Navigator & { deviceMemory?: number })
    .deviceMemory;
  const lowMemory = typeof memory === "number" && memory <= 1;
  return reducedMotion || lowMemory;
}

function delay(ms: number): CSSProperties {
  return { animationDelay: `${ms}ms` };
}

function Panel({
  title,
  subtitle,
  delayMs,
  children,
}: {
  title: string;
  subtitle?: string;
  delayMs: number;
  children: React.ReactNode;
}) {
  return (
    <section
      className="gx-rise rounded-3xl border border-gold-400/30 bg-burgundy-950/45 p-5 sm:p-6"
      style={delay(delayMs)}
    >
      <h2 className="font-display text-2xl uppercase tracking-wide text-gold-300">
        {title}
      </h2>
      {subtitle && <p className="mt-1 text-sm text-ivory-200">{subtitle}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

function InfoRow({
  icon,
  children,
}: {
  icon: UiIconName;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-400/20 text-gold-300">
        <UiIcon name={icon} className="h-5 w-5" />
      </span>
      <div className="min-w-0 pt-0.5 text-ivory-50">{children}</div>
    </li>
  );
}

export function GiftExperience({ card }: { card: FamilyCard }) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [lite, setLite] = useState<boolean | null>(null);
  const timerRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const api = useCardActions(card, cardRef, phase === "revealed");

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
    if (lite === true) {
      reveal();
      return;
    }
    setPhase("opening");
    timerRef.current = window.setTimeout(reveal, OPEN_DURATION_MS);
  }

  const snow =
    lite === false ? (
      <div className="gx-snow" aria-hidden="true">
        {SNOW.map((style, i) => (
          <span key={i} style={style} />
        ))}
      </div>
    ) : null;

  const toast = (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md"
    >
      {api.status ? (
        <p className="gx-rise pointer-events-auto rounded-2xl bg-ivory-50 px-4 py-3 text-center text-sm font-medium text-burgundy-900 shadow-xl">
          {api.status}
        </p>
      ) : null}
    </div>
  );

  if (phase !== "revealed") {
    return (
      <>
        {snow}
        <div className="relative z-10 flex flex-col items-center py-6 text-center text-ivory-50">
          <p className="text-sm font-semibold uppercase tracking-widest text-gold-300">
            Registration saved
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold uppercase leading-tight">
            You are registered!
          </h1>
          <p className="mt-2 max-w-sm text-ivory-200">
            A gift is waiting for you. Tap the button to open it.
          </p>

          <div className="mt-4 w-full overflow-hidden pt-14">
            <GiftBox opening={phase === "opening"} />
          </div>

          <Button
            onClick={openGift}
            disabled={phase === "opening"}
            className="mt-2 w-full max-w-xs"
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
        {toast}
      </>
    );
  }

  const phoneForDirections = CONTACTS[2];

  return (
    <>
      {snow}
      <div className="relative z-10 space-y-6 pb-10">
        <p
          className="gx-rise text-center text-sm font-semibold uppercase tracking-[0.25em] text-gold-300"
          style={delay(0)}
        >
          Merry Christmas, {formatName(card.guardian.firstName)}!
        </p>

        <div className="gx-card-wrap">
          <div className="gx-card-glow" aria-hidden="true" />
          <div className="gx-card-frame">
            <FitToWidth designWidth={CARD_WIDTH}>
              <RegistrationCard ref={cardRef} card={card} />
            </FitToWidth>
          </div>
        </div>

        <div className="gx-rise" style={delay(1100)}>
          <YourCardActions api={api} />
        </div>

        <div className="gx-rise" style={delay(1250)}>
          <GiftMessage headingRef={headingRef} />
        </div>

        <Panel title="Retreat details" delayMs={1400}>
          <ul className="space-y-4">
            <InfoRow icon="calendar">
              <p className="font-semibold">{EVENT.dateDisplay}</p>
              <p className="text-sm text-ivory-200">
                {EVENT.schedule
                  .map((slot) => `${slot.label} ${slot.time}`)
                  .join(" · ")}
                {EVENT.freeFeeding ? " · Free feeding" : ""}
              </p>
            </InfoRow>
            <InfoRow icon="pin">
              <p className="font-semibold">{EVENT.venueName}</p>
              <p className="text-sm text-ivory-200">{EVENT.venueAddress}</p>
            </InfoRow>
            <InfoRow icon="phone">
              <a
                href={`tel:${phoneForDirections.tel}`}
                className="font-semibold underline decoration-gold-400 underline-offset-4"
              >
                Call for directions: {phoneForDirections.display}
              </a>
            </InfoRow>
          </ul>
        </Panel>

        <Panel
          title="Spread the word"
          subtitle="Invite your friends and family to the retreat."
          delayMs={1550}
        >
          <SpreadTheWord api={api} />
        </Panel>

        <Panel
          title="Follow us"
          subtitle="Updates, highlights and lots more."
          delayMs={1700}
        >
          <FollowUs />
        </Panel>

        <p className="text-center text-sm text-ivory-200">
          <Link href="/" className="underline">
            Back to homepage
          </Link>
        </p>
      </div>
      {toast}
    </>
  );
        }

import { forwardRef } from "react";
import { EVENT } from "@/lib/constants";
import type { FamilyCard } from "@/lib/types";

export const CARD_WIDTH = 360;

function idTextClass(id: string): string {
  if (id.length <= 14) return "text-4xl";
  if (id.length <= 20) return "text-3xl";
  return "text-2xl";
}

export const RegistrationCard = forwardRef<
  HTMLDivElement,
  { card: FamilyCard }
>(function RegistrationCard({ card }, ref) {
  const isFamily = card.familyId !== null;
  const mainId = card.familyId ?? card.guardian.participantId;

  return (
    <div
      ref={ref}
      style={{ width: CARD_WIDTH }}
      className="rounded-[28px] bg-gradient-to-br from-gold-300 via-gold-500 to-gold-600 p-1 text-left shadow-2xl"
    >
      <div className="rounded-[24px] bg-gradient-to-b from-burgundy-900 via-burgundy-800 to-burgundy-700 px-5 pb-6 pt-6 text-ivory-50">
        <div className="flex flex-col items-center text-center">
          <img
            src="/images/logo.jpeg"
            alt="Living Christ Disciples Assembly International logo"
            width={64}
            height={64}
            className="h-16 w-16 rounded-full bg-white p-0.5"
          />
          <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300">
            {EVENT.church}
          </p>
          <h3 className="mt-3 font-display text-3xl font-bold uppercase leading-none">
            National December Retreat{" "}
            <span className="text-gold-400">2026</span>
          </h3>
          <p className="mt-2 font-display text-lg uppercase text-gold-300">
            {EVENT.theme}
          </p>
          <p className="text-xs text-gold-400">({EVENT.scripture})</p>
        </div>

        <div className="my-5 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-gold-500/60" />
          <span className="text-gold-400">✦</span>
          <span className="h-px flex-1 bg-gold-500/60" />
        </div>

        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-300">
            {isFamily ? "Family registration no." : "Registration no."}
          </p>
          <p
            className={`mt-1 break-all font-display font-bold leading-tight tracking-wide text-gold-400 ${idTextClass(
              mainId
            )}`}
          >
            {mainId}
          </p>
        </div>

        <div className="mt-5 rounded-2xl bg-ivory-50 p-4 text-ink-900">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-700">
            {isFamily ? "Parent / guardian" : "Registered"}
          </p>
          <p className="break-words text-base font-semibold leading-snug">
            {card.guardian.firstName} {card.guardian.lastName}
          </p>
          {isFamily && (
            <p className="text-xs text-ink-700">
              {card.guardian.participantId}
            </p>
          )}

          {card.children.length > 0 && (
            <>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-ink-700">
                Children ({card.children.length})
              </p>
              <ul className="mt-1 divide-y divide-ink-500/20">
                {card.children.map((child) => (
                  <li key={child.participantId} className="py-2">
                    <p className="break-words text-sm font-semibold leading-snug">
                      {child.firstName} {child.lastName}
                    </p>
                    <p className="text-xs text-ink-700">
                      {child.participantId}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="mt-5 text-center">
          <p className="text-sm font-semibold text-ivory-50">
            {EVENT.dateDisplay}
          </p>
          <p className="mt-1 text-xs leading-snug text-ivory-200">
            {EVENT.venueName}, {EVENT.venueAddress}
          </p>
          <p className="mt-3 text-xs italic text-gold-300">
            We can’t wait to welcome you!
          </p>
        </div>
      </div>
    </div>
  );
});

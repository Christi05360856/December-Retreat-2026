import { forwardRef } from "react";
import { EVENT } from "@/lib/constants";
import type { FamilyCard } from "@/lib/types";
import { formatName } from "@/lib/validation";
import { ChristmasDecor, TreeIcon } from "./art";

export const CARD_WIDTH = 360;

function nameClass(name: string): string {
  if (name.length > 30) return "rc-name rc-name--sm";
  if (name.length > 21) return "rc-name rc-name--md";
  return "rc-name";
}

function idClass(id: string): string {
  if (id.length > 25) return "rc-id rc-id--xs";
  if (id.length > 20) return "rc-id rc-id--sm";
  if (id.length > 15) return "rc-id rc-id--md";
  return "rc-id";
}

export const RegistrationCard = forwardRef<
  HTMLDivElement,
  { card: FamilyCard }
>(function RegistrationCard({ card }, ref) {
  const isFamily = card.familyId !== null;
  const mainId = card.familyId ?? card.guardian.participantId;
  const fullName = formatName(
    `${card.guardian.firstName} ${card.guardian.lastName}`
  );

  return (
    <div ref={ref} className="rc-wrap" style={{ width: CARD_WIDTH }}>
      <div className="rc-snow" />
      <div className="rc-stack">
        <div className="rc-back" />
        <div className="rc-paper">
          <ChristmasDecor id="rcdecor" className="rc-decor" />

          <div className="rc-head">
            <img
              src="/images/logo.jpeg"
              alt="Living Christ Disciples Assembly International logo"
              width={46}
              height={46}
              className="rc-logo"
            />
            <p className="rc-church">{EVENT.church}</p>
          </div>

          <div className="rc-body">
            <p className={nameClass(fullName)}>{fullName}</p>

            <p className="rc-label">
              {isFamily ? "Family registration no." : "Registration no."}
            </p>
            <p className={idClass(mainId)}>{mainId}</p>

            {card.hostel && (
              <p className="rc-hostel">
                <span className="rc-hostel-label">Hostel</span>
                <span className="rc-hostel-name">{card.hostel}</span>
              </p>
            )}

            {isFamily && (
              <div className="rc-family">
                <p className="rc-label rc-label--left">
                  Parent / guardian · {card.guardian.participantId}
                </p>
                <p className="rc-label rc-label--left rc-label--gap">
                  Children ({card.children.length})
                </p>
                <ul className="rc-kids">
                  {card.children.map((child) => (
                    <li key={child.participantId}>
                      <span className="rc-kid-name">
                        {formatName(`${child.firstName} ${child.lastName}`)}
                      </span>
                      <span className="rc-kid-id">{child.participantId}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rc-wish">
              <div className="rc-wish-title">
                <TreeIcon className="rc-tree" />
                <span>Merry Christmas</span>
                <TreeIcon className="rc-tree" />
              </div>
              <p className="rc-wish-text">
                May God’s perfect gift fill your Christmas with joy.
              </p>
            </div>
          </div>

          <p className="rc-foot">See you at December Retreat</p>
        </div>
      </div>
    </div>
  );
});

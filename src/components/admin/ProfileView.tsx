import Link from "next/link";
import { formatDateTime } from "@/lib/admin-format";
import type { Profile } from "@/lib/admin-participants";
import type { FamilyCard } from "@/lib/types";
import { EditParticipant } from "./EditParticipant";
import { AdminCardDownload } from "./AdminCardDownload";
import { RegistrationStatus } from "./RegistrationStatus";
import { formatMonthDay } from "@/lib/dates";
import { genderLabel } from "@/lib/gender";
import { formatName, formatPhoneLocal } from "@/lib/validation";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="ad-dl-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const revoked = status === "revoked";
  return (
    <span className={`ad-badge ad-badge--${revoked ? "revoked" : "active"}`}>
      {revoked ? "Revoked" : "Active"}
    </span>
  );
}

export function ProfileView({
  profile: p,
  card,
}: {
  profile: Profile;
  card: FamilyCard | null;
}) {
  return (
    <>
      <p className="ad-crumb">
        <Link href="/admin/participants">← Participants</Link>
      </p>
      <h1 className="ad-h1">
        {formatName(`${p.firstName} ${p.lastName}`)}
        <StatusBadge status={p.status} />
      </h1>
      <p className="ad-sub">
        {p.participantId} · {p.type === "child" ? "Child" : "Adult / guardian"}
      </p>

      {p.status !== p.groupStatus && p.groupStatus === "revoked" && (
        <p className="ad-note">
          This person&apos;s family registration is revoked.
        </p>
      )}

      {card && <AdminCardDownload card={card} />}

      <section className="ad-panel">
        <h2>Registration</h2>
        <dl className="ad-dl">
          <Row label="Participant ID">{p.participantId}</Row>
          <Row label="Family ID">{p.familyId ?? "None (registered alone)"}</Row>
          <Row label="Participant type">
            {p.type === "child" ? "Child" : "Adult / guardian"}
          </Row>
          <Row label="Registration status">
            <StatusBadge status={p.status} />
          </Row>
          <Row label="On-site check-in">
            {p.checkedIn ? (
              <>
                Checked in
                {p.checkedInAt ? ` · ${formatDateTime(p.checkedInAt)}` : ""}
                {p.checkedInBy ? ` · ${p.checkedInBy}` : ""}
              </>
            ) : (
              "Not checked in"
            )}
          </Row>
          <Row label="Registered on">{formatDateTime(p.createdAt)}</Row>
          {p.updatedAt && (
            <Row label="Last edited">{formatDateTime(p.updatedAt)}</Row>
          )}
        </dl>
      </section>

      <section className="ad-panel">
        <h2>Details</h2>
        <dl className="ad-dl">
          <Row label="First name">{formatName(p.firstName)}</Row>
          <Row label="Last name">{formatName(p.lastName)}</Row>
          <Row label="Phone number">
            {p.phone ? formatPhoneLocal(p.phone) : "Not required for children"}
          </Row>
          <Row label="Email">{p.email ?? "Not supplied"}</Row>
          {p.type === "adult" && (
            <Row label="Gender">{genderLabel(p.gender)}</Row>
          )}
          <Row label="Hostel">
            {p.hostel
              ? p.type === "child"
                ? `${p.hostel} (with guardian)`
                : p.hostel
              : p.type === "child"
                ? "Follows the guardian once gender is set"
                : "Not allocated: set gender in Edit details"}
          </Row>
          <Row label="Member / Invitee">
            {p.attendeeType === "invitee" ? "Invitee" : "Member"}
          </Row>
          {p.attendeeType === "invitee" ? (
            <Row label="Region / Assembly">Not applicable (invitee)</Row>
          ) : (
            <>
              <Row label="Region">{p.region || "—"}</Row>
              <Row label="Assembly">{p.assembly || "—"}</Row>
            </>
          )}
          <Row label="Date of birth">{formatMonthDay(p.dobMonth, p.dobDay)}</Row>
        </dl>
      </section>

      {p.status !== "revoked" && p.groupStatus !== "revoked" && (
        <EditParticipant profile={p} />
      )}

      <RegistrationStatus profile={p} />

      <section className="ad-panel">
        <h2>{p.type === "child" ? "Guardian" : "Children"}</h2>
        {p.type === "child" ? (
          p.guardian ? (
            <p>
              <Link href={`/admin/participants/${p.guardian.id}`}>
                {formatName(p.guardian.name)}
              </Link>{" "}
              · {p.guardian.participantId}
            </p>
          ) : (
            <p className="ad-empty">Guardian record not found.</p>
          )
        ) : p.children.length === 0 ? (
          <p className="ad-empty">No children registered with this person.</p>
        ) : (
          <ul className="ad-list">
            {p.children.map((c) => (
              <li key={c.id}>
                <span>
                  <strong>
                    <Link href={`/admin/participants/${c.id}`}>
                      {formatName(c.name)}
                    </Link>
                  </strong>
                  <small>{c.participantId}</small>
                </span>
                <StatusBadge status={c.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

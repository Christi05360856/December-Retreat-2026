import Link from "next/link";
import type { ActivityPage } from "@/lib/admin-activity";
import { formatDateTime } from "@/lib/admin-format";

const ACTIONS: Record<string, string> = {
  "admin.sign_in": "Signed in",
  "admin.sign_out": "Signed out",
  "admin.access_denied": "Sign-in refused",
  "admin.approve": "Approved an admin",
  "admin.reapprove": "Approved an admin again",
  "admin.suspend": "Suspended an admin",
  "admin.reactivate": "Reactivated an admin",
  "admin.revoke": "Revoked admin access",
  "participant.edit": "Edited a participant",
  "participant.revoke": "Revoked a registration",
  "participant.restore": "Restored a registration",
  "export.participants": "Downloaded Excel export",
};

const FIELDS: Record<string, string> = {
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
  email: "Email",
  assembly: "Assembly",
  region: "Region",
  dobMonth: "Birth month",
  dobDay: "Birth day",
  status: "Status",
  scope: "Scope",
  affected: "People affected",
  childrenUpdated: "Children updated",
  totalActive: "Active participants",
  adults: "Adults",
  children: "Children",
  revoked: "Revoked",
};

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "none";
  return String(value);
}

function Changes({
  before,
  after,
}: {
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}) {
  const keys = Array.from(
    new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})])
  );
  if (keys.length === 0) return null;

  return (
    <details>
      <summary>Show details</summary>
      <ul className="ad-list">
        {keys.map((key) => {
          const had = before ? key in before : false;
          return (
            <li key={key}>
              <span>
                <strong>{FIELDS[key] ?? key}</strong>{" "}
                {had ? (
                  <>
                    {show(before?.[key])} → {show(after?.[key])}
                  </>
                ) : (
                  show(after?.[key])
                )}
              </span>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

export function ActivityView({
  page,
  after,
}: {
  page: ActivityPage;
  after: string;
}) {
  return (
    <>
      <h1 className="ad-h1">Activity</h1>
      <p className="ad-sub">
        A read-only history of sign-ins, edits, revocations, restorations,
        downloads and admin changes. It cannot be edited or deleted from this
        site. Newest first.
      </p>

      <section className="ad-panel">
        {page.rows.length === 0 ? (
          <p className="ad-empty">Nothing has been recorded yet.</p>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Who</th>
                  <th scope="col">What</th>
                  <th scope="col">Record</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {page.rows.map((row) => (
                  <tr key={row.id}>
                    <td>{formatDateTime(row.at)}</td>
                    <td>{row.adminEmail || "—"}</td>
                    <td>{ACTIONS[row.action] ?? row.action}</td>
                    <td>{row.targetId || "—"}</td>
                    <td>
                      <div>{row.summary}</div>
                      {row.reason && (
                        <small className="ad-muted">Reason: {row.reason}</small>
                      )}
                      <Changes before={row.before} after={row.after} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(after || page.nextCursor) && (
          <nav className="ad-pager" aria-label="Pages">
            {after ? (
              <Link href="/admin/activity">← Back to newest</Link>
            ) : (
              <span />
            )}
            {page.nextCursor && (
              <Link href={`/admin/activity?after=${page.nextCursor}`}>
                Older →
              </Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}

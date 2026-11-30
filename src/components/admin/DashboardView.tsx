import Link from "next/link";
import { formatDateTime } from "@/lib/admin-format";
import type { DashboardStats } from "@/lib/admin-stats";

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="ad-stat">
      <p className="ad-stat-num">{value}</p>
      <p className="ad-stat-label">{label}</p>
    </div>
  );
}

export function DashboardView({ stats }: { stats: DashboardStats }) {
  const maxRegion = Math.max(1, ...stats.byRegion.map((r) => r.count));
  const maxAssembly = Math.max(1, ...stats.byAssembly.map((a) => a.count));
  const isEmpty = stats.totalParticipants === 0 && stats.revoked === 0;
  const countedRevoked = stats.revoked;

  return (
    <>
      <h1 className="ad-h1">Overview</h1>
      <p className="ad-sub">Live figures from the registration records.</p>

      <div className="ad-stats">
        <Stat value={stats.totalParticipants} label="Total participants" />
        <Stat value={stats.adults} label="Adults" />
        <Stat value={stats.children} label="Children" />
        <Stat value={stats.families} label="Family registrations" />
        <Stat value={stats.members} label="Members" />
        <Stat value={stats.invitees} label="Invitees" />
      </div>

      <p className="ad-note">
        Revoked registrations (not counted above):{" "}
        <strong>{countedRevoked}</strong>
        {countedRevoked > 0 && (
          <>
            {" · "}
            <Link href="/admin/participants?status=revoked">View them</Link>
          </>
        )}
      </p>

      {isEmpty && (
        <section className="ad-panel">
          <p className="ad-empty">
            No registrations yet. The figures will appear here as soon as
            people register.
          </p>
        </section>
      )}

      <div className="ad-grid-2">
        <section className="ad-panel">
          <h2>By region</h2>
          {stats.byRegion.map((row) => (
            <div key={row.label} className="ad-bar-row">
              <span className="ad-bar-label">{row.label}</span>
              <span className="ad-bar" aria-hidden="true">
                <span style={{ width: `${(row.count / maxRegion) * 100}%` }} />
              </span>
              <span className="ad-bar-count">{row.count}</span>
            </div>
          ))}
        </section>

        <section className="ad-panel">
          <h2>Latest registrations</h2>
          {stats.latest.length === 0 ? (
            <p className="ad-empty">Nothing yet.</p>
          ) : (
            <ul className="ad-list">
              {stats.latest.map((item) => (
                <li key={item.groupId}>
                  <span>
                    <strong>
                      {item.guardianId ? (
                        <Link href={`/admin/participants/${item.guardianId}`}>
                          {item.name}
                        </Link>
                      ) : (
                        item.name
                      )}
                    </strong>
                    <small>
                      {item.participantId}
                      {item.attendeeType === "invitee"
                        ? " · Invitee"
                        : ` · ${item.assembly}, ${item.region}`}
                    </small>
                  </span>
                  <span className="ad-pill">
                    {item.childCount > 0
                      ? `+${item.childCount} child${
                          item.childCount === 1 ? "" : "ren"
                        }`
                      : "Solo"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="ad-panel">
        <h2>Recently updated records</h2>
        {stats.recentlyUpdated.length === 0 ? (
          <p className="ad-empty">No records have been edited yet.</p>
        ) : (
          <ul className="ad-list">
            {stats.recentlyUpdated.map((item) => (
              <li key={item.id}>
                <span>
                  <strong>
                    <Link href={`/admin/participants/${item.id}`}>
                      {item.name}
                    </Link>
                  </strong>
                  <small>{item.participantId}</small>
                </span>
                <span className="ad-pill">{formatDateTime(item.updatedAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="ad-panel">
        <h2>By assembly</h2>
        {stats.byAssembly.map((row) => (
          <div key={row.label} className="ad-bar-row">
            <span className="ad-bar-label">
              {row.label}
              <small>{row.region}</small>
            </span>
            <span className="ad-bar" aria-hidden="true">
              <span style={{ width: `${(row.count / maxAssembly) * 100}%` }} />
            </span>
            <span className="ad-bar-count">{row.count}</span>
          </div>
        ))}
      </section>
    </>
  );
                }

import Link from "next/link";
import { ASSEMBLIES, REGIONS } from "@/lib/constants";
import {
  PAGE_SIZE,
  type ParticipantFilters,
  type SearchResult,
} from "@/lib/admin-participants";
import { formatName, formatPhoneLocal } from "@/lib/validation";


function pageHref(filters: ParticipantFilters, after: string | null): string {
  const params = new URLSearchParams();
  (["q", "region", "assembly", "type", "status", "attendeeType"] as const).forEach(
    (key) => {
      if (filters[key]) params.set(key, filters[key]);
    }
  );
  if (after) params.set("after", after);
  const query = params.toString();
  return query ? `/admin/participants?${query}` : "/admin/participants";
}

export function ParticipantsView({
  filters,
  result,
}: {
  filters: ParticipantFilters;
  result: SearchResult;
}) {
  const hasFilter = Boolean(
    filters.q ||
      filters.region ||
      filters.assembly ||
      filters.type ||
      filters.status ||
      filters.attendeeType
  );

  return (
    <>
      <h1 className="ad-h1">Participants</h1>
      <p className="ad-sub">
        Search by name, participant ID, family ID or phone number. Showing{" "}
        {PAGE_SIZE} at a time, in registration order.
      </p>
      <p>
        <a href="/api/admin/export" className="ad-btn ad-btn--outline">
          Download Excel (all registrations)
        </a>
      </p>

      <form method="get" className="ad-panel ad-filters">
        <div className="ad-field ad-field--wide">
          <label htmlFor="f-q">Search</label>
          <input
            id="f-q"
            name="q"
            type="search"
            className="ad-input"
            placeholder="Name, ID, family ID or phone"
            defaultValue={filters.q}
            autoComplete="off"
          />
        </div>
        <div className="ad-field">
          <label htmlFor="f-region">Region</label>
          <select id="f-region" name="region" className="ad-input" defaultValue={filters.region}>
            <option value="">All regions</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div className="ad-field">
          <label htmlFor="f-assembly">Assembly</label>
          <select id="f-assembly" name="assembly" className="ad-input" defaultValue={filters.assembly}>
            <option value="">All assemblies</option>
            {REGIONS.map((r) => (
              <optgroup key={r} label={r}>
                {ASSEMBLIES.filter((a) => a.region === r).map((a) => (
                  <option key={a.name} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div className="ad-field">
          <label htmlFor="f-type">Type</label>
          <select id="f-type" name="type" className="ad-input" defaultValue={filters.type}>
            <option value="">Adults and children</option>
            <option value="adult">Adults / guardians</option>
            <option value="child">Children</option>
          </select>
        </div>
        <div className="ad-field">
          <label htmlFor="f-attendee">Member / Invitee</label>
          <select
            id="f-attendee"
            name="attendeeType"
            className="ad-input"
            defaultValue={filters.attendeeType}
          >
            <option value="">All</option>
            <option value="member">Members</option>
            <option value="invitee">Invitees</option>
          </select>
        </div>
        <div className="ad-field">
          <label htmlFor="f-status">Status</label>
          <select id="f-status" name="status" className="ad-input" defaultValue={filters.status}>
            <option value="">All statuses</option>
            <option value="active">Active</option>
            <option value="revoked">Revoked</option>
          </select>
        </div>
        <div className="ad-filter-actions">
          <button type="submit" className="ad-btn">
            Search
          </button>
          {hasFilter && (
            <Link href="/admin/participants" className="ad-btn ad-btn--outline">
              Clear
            </Link>
          )}
        </div>
      </form>

      <section className="ad-panel">
        {result.tooShort ? (
          <p className="ad-empty">Type at least 2 letters or numbers to search.</p>
        ) : result.rows.length === 0 ? (
          <p className="ad-empty">
            {hasFilter
              ? "No participants match your search."
              : "No registrations yet."}
          </p>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th scope="col">Participant ID</th>
                  <th scope="col">Name</th>
                  <th scope="col">Phone</th>
                  <th scope="col">Family ID</th>
                  <th scope="col">Assembly</th>
                  <th scope="col">Member / Invitee</th>
                  <th scope="col">Type</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <Link href={`/admin/participants/${row.id}`}>
                        {row.participantId}
                      </Link>
                    </td>
                    <td>
                      {formatName(`${row.firstName} ${row.lastName}`)}
                    </td>
                    <td>{row.phone ? formatPhoneLocal(row.phone) : "—"}</td>
                    <td>{row.familyId ?? "—"}</td>
                    <td>
                      {row.attendeeType === "invitee" ? (
                        <span className="ad-muted">—</span>
                      ) : (
                        <>
                          {row.assembly}
                          <small className="ad-muted"> {row.region}</small>
                        </>
                      )}
                    </td>
                    <td>
                      {row.attendeeType === "invitee" ? "Invitee" : "Member"}
                    </td>
                    <td>{row.type === "child" ? "Child" : "Adult"}</td>
                    <td>
                      <span
                        className={`ad-badge ad-badge--${
                          row.status === "revoked" ? "revoked" : "active"
                        }`}
                      >
                        {row.status === "revoked" ? "Revoked" : "Active"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {(filters.after || result.nextCursor) && (
          <nav className="ad-pager" aria-label="Pages">
            {filters.after ? (
              <Link href={pageHref({ ...filters, after: "" }, null)}>
                ← Back to first page
              </Link>
            ) : (
              <span />
            )}
            {result.nextCursor && (
              <Link href={pageHref(filters, result.nextCursor)}>Next page →</Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}

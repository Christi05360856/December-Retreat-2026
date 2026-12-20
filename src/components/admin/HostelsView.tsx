"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { HostelOverview } from "@/lib/admin-hostels";
import type { Gender } from "@/lib/gender";
import { formatPhoneLocal } from "@/lib/validation";

export function HostelsView({ overview }: { overview: HostelOverview }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  async function choose(participantDocId: string, gender: Gender) {
    if (busyId) return;
    setBusyId(participantDocId);
    setError(null);
    try {
      const response = await fetch("/api/admin/hostels/gender", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ participantDocId, gender }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        hostel?: string;
      } | null;
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.ok && data?.ok && data.hostel) {
        setDone((d) => ({ ...d, [participantDocId]: data.hostel as string }));
        router.refresh();
      } else {
        setError(data?.error ?? "We could not save this. Please try again.");
      }
    } catch {
      setError("Network problem. Nothing was saved. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  const shown = overview.pending;

  return (
    <>
      <h1 className="ad-h1">Hostels</h1>
      <p className="ad-sub">
        Women are placed at random in Joy, Faith, Peace or Love. Men are placed
        in Mercy. A parent and their children always share one hostel.
      </p>

      <div className="ad-stats">
        {overview.hostels.map((h) => (
          <div className="ad-stat" key={h.name}>
            <p className="ad-stat-num">{h.people}</p>
            <p className="ad-stat-label">
              {h.name} · {h.families} {h.families === 1 ? "family" : "families"}
            </p>
          </div>
        ))}
        <div className="ad-stat">
          <p className="ad-stat-num">{shown.length}</p>
          <p className="ad-stat-label">Waiting for gender</p>
        </div>
      </div>

      <section className="ad-panel">
        <h2>Earlier registrations</h2>
        <p className="ad-muted">
          These people registered before gender was collected. Choose Female or
          Male and the hostel is allocated straight away; their card shows it
          the next time it is opened.
        </p>
        {error && <p role="alert" className="ad-error">{error}</p>}
        {shown.length === 0 ? (
          <p className="ad-empty">Everyone has a hostel. Nothing waiting.</p>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Name</th>
                  <th scope="col">Phone</th>
                  <th scope="col">Children</th>
                  <th scope="col">Assembly</th>
                  <th scope="col">Set gender</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((f) => (
                  <tr key={f.participantDocId}>
                    <td>
                      <Link href={`/admin/participants/${f.participantDocId}`}>
                        {f.familyId ?? f.participantId}
                      </Link>
                    </td>
                    <td>{f.name}</td>
                    <td>{f.phone ? formatPhoneLocal(f.phone) : "—"}</td>
                    <td>{f.children}</td>
                    <td>
                      {f.attendeeType === "invitee" ? (
                        <span className="ad-muted">Invitee</span>
                      ) : (
                        f.assembly
                      )}
                    </td>
                    <td>
                      {done[f.participantDocId] ? (
                        <span className="ad-ok">→ {done[f.participantDocId]}</span>
                      ) : (
                        <span style={{ display: "inline-flex", gap: 8 }}>
                          <button
                            type="button"
                            className="ad-btn ad-btn--outline"
                            disabled={busyId !== null}
                            onClick={() => choose(f.participantDocId, "female")}
                          >
                            Female
                          </button>
                          <button
                            type="button"
                            className="ad-btn ad-btn--outline"
                            disabled={busyId !== null}
                            onClick={() => choose(f.participantDocId, "male")}
                          >
                            Male
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}

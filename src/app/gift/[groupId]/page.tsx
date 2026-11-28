import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EVENT } from "@/lib/constants";
import { loadFamilyCard } from "@/lib/registration";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Registration saved | ${EVENT.title}`,
  robots: { index: false, follow: false },
};

export default async function GiftPage({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  const { groupId } = await params;
  if (!/^[A-Za-z0-9]{10,40}$/.test(groupId)) notFound();

  const card = await loadFamilyCard(groupId);
  if (!card) notFound();

  const hasChildren = card.children.length > 0;

  return (
    <main className="min-h-screen bg-gradient-to-b from-burgundy-900 to-burgundy-700 px-4 py-10">
      <div className="mx-auto w-full max-w-xl rounded-3xl bg-ivory-50 p-6 shadow-xl sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-widest text-gold-600">
          Registration saved
        </p>
        <h1 className="mt-2 break-words font-display text-3xl uppercase text-burgundy-800">
          {card.familyId
            ? `Family ID: ${card.familyId}`
            : `Registration ID: ${card.guardian.participantId}`}
        </h1>

        {card.status === "revoked" && (
          <p className="mt-3 rounded-xl bg-burgundy-600/10 p-3 text-burgundy-800">
            This registration has been revoked. Please contact the retreat
            administrator.
          </p>
        )}

        <h2 className="mt-6 text-sm font-semibold text-ink-700">
          {hasChildren ? "Parent / guardian" : "Registered"}
        </h2>
        <p className="break-words text-lg font-medium text-ink-900">
          {card.guardian.firstName} {card.guardian.lastName} ·{" "}
          {card.guardian.participantId}
        </p>

        {hasChildren && (
          <>
            <h2 className="mt-5 text-sm font-semibold text-ink-700">
              Children
            </h2>
            <ul className="mt-1 space-y-1">
              {card.children.map((child) => (
                <li
                  key={child.participantId}
                  className="break-words text-lg text-ink-900"
                >
                  {child.firstName} {child.lastName} · {child.participantId}
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="mt-6 text-sm text-ink-700">
          Your Christmas gift reveal and downloadable registration card are
          coming in the next update.
        </p>

        <Link
          href="/"
          className="mt-6 inline-block text-sm font-medium text-burgundy-700 underline"
        >
          Back to homepage
        </Link>
      </div>
    </main>
  );
}

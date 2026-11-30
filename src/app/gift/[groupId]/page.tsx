import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GiftExperience } from "@/components/gift/GiftExperience";
import { EVENT } from "@/lib/constants";
import { formatName } from "@/lib/names";
import { loadFamilyCard } from "@/lib/registration";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Your registration | ${EVENT.title}`,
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

  if (card.status === "revoked") {
    return (
      <main className="min-h-screen bg-gradient-to-b from-burgundy-950 via-burgundy-900 to-burgundy-700 px-4 py-10">
        <div className="mx-auto w-full max-w-xl rounded-3xl bg-ivory-50 p-6 shadow-xl">
          <h1 className="font-display text-3xl uppercase text-burgundy-800">
            Registration unavailable
          </h1>
          <p className="mt-3 text-ink-900">
            This registration has been revoked. Please contact the retreat
            administrator.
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

  return (
    <main className="min-h-screen overflow-x-hidden bg-gradient-to-b from-burgundy-950 via-burgundy-900 to-burgundy-700 px-4 py-8">
      <div className="mx-auto w-full max-w-xl">
        <GiftExperience card={card} />

        <noscript>
          <div className="rounded-3xl bg-ivory-50 p-6 text-ink-900">
            <h1 className="font-display text-2xl uppercase text-burgundy-800">
              {card.familyId
                ? `Family ID: ${card.familyId}`
                : `Registration ID: ${card.guardian.participantId}`}
            </h1>
            <p className="mt-2">
              {formatName(`${card.guardian.firstName} ${card.guardian.lastName}`)} ·{" "}
              {card.guardian.participantId}
            </p>
            <ul className="mt-2">
              {card.children.map((child) => (
                <li key={child.participantId}>
                  {formatName(`${child.firstName} ${child.lastName}`)} · {child.participantId}
                </li>
              ))}
            </ul>
          </div>
        </noscript>
      </div>
    </main>
  );
}

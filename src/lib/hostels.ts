import { randomInt } from "node:crypto";
import type { Gender } from "@/lib/gender";

/*
  Hostel allocation rules (one hostel per FAMILY, decided by the guardian):

    Female guardian -> one of Joy, Faith, Peace, Love (random)
    Male guardian   -> Mercy

  A mother and her children share the mother's hostel. A father and his
  children share Mercy. Children's own gender is therefore not needed.
*/

export const FEMALE_HOSTELS = ["Joy", "Faith", "Peace", "Love"] as const;
export const MALE_HOSTELS = ["Mercy"] as const;
export const ALL_HOSTELS: readonly string[] = [
  ...FEMALE_HOSTELS,
  ...MALE_HOSTELS,
];

export function hostelsForGender(gender: Gender): readonly string[] {
  return gender === "female" ? FEMALE_HOSTELS : MALE_HOSTELS;
}

/* Only hostel names we know about are ever shown on a card. */
export function cleanHostel(value: unknown): string | null {
  return typeof value === "string" && ALL_HOSTELS.includes(value)
    ? value
    : null;
}

/*
  Picks the hostel for a family.
  - If the family already has a hostel that is valid for this gender, it is
    KEPT. Saving an edit twice, or re-running a backfill, never moves anyone.
  - Otherwise a hostel is chosen at random from the ones for this gender.
  `random` is injectable so the logic can be tested.
*/
export function pickHostel(
  gender: Gender,
  current: unknown,
  random: (max: number) => number = (max) => randomInt(max)
): string {
  const options = hostelsForGender(gender);
  const existing = cleanHostel(current);
  if (existing && options.includes(existing)) return existing;
  return options[random(options.length)];
}

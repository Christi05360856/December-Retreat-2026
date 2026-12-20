/* Browser-safe gender helpers (no server-only imports). */
export const GENDERS = ["female", "male"] as const;
export type Gender = (typeof GENDERS)[number];

export function isGender(value: unknown): value is Gender {
  return value === "female" || value === "male";
}

export function genderLabel(value: string | null | undefined): string {
  if (value === "female") return "Female";
  if (value === "male") return "Male";
  return "Not set";
}

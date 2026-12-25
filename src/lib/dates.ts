export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export function daysInMonth(month: number): number {
  return DAYS_IN_MONTH[month - 1] ?? 31;
}

export function formatMonthDay(
  month: number | null | undefined,
  day: number | null | undefined
): string {
  if (!month || !day) return "Not provided";
  return `${day} ${MONTHS[month - 1] ?? ""}`.trim();
}

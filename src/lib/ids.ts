export function surnameToPrefix(lastName: string): string {
  const letters = lastName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z]/g, "")
    .toUpperCase()
    .slice(0, 20);
  return letters.length > 0 ? letters : "GUEST";
}

export function formatParticipantId(prefix: string, sequence: number): string {
  return `${prefix}_${String(sequence).padStart(3, "0")}`;
}

export function formatFamilyId(prefix: string, sequence: number): string {
  return `${prefix}_FAM-${String(sequence).padStart(2, "0")}`;
}

export function normalizeNameKey(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}]/gu, "");
}

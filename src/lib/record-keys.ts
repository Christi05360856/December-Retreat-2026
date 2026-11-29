import { randomBytes } from "node:crypto";

/*
  A time-sortable record ID: the first 9 characters are the creation time,
  the rest is random. Sorting by ID gives registration order.
  Only letters and digits, so it is safe in links.
*/
export function newSortableId(now: number = Date.now()): string {
  const time = now.toString(36).padStart(9, "0");
  const random = randomBytes(8).toString("hex");
  return `${time}${random}`;
}

/*
  Search tokens: every word of the name, the participant ID and the phone
  number, cut into prefixes of 2 or more characters. This lets the admin
  search type "ade" and find "Adewale" without a paid search service.
*/
export function buildSearchTokens(input: {
  firstName: string;
  lastName: string;
  participantId: string;
  phone?: string | null;
}): string[] {
  const tokens = new Set<string>();

  const addPrefixes = (raw: string) => {
    const clean = raw.toLowerCase().replace(/[^\p{L}\p{N}_-]/gu, "");
    const max = Math.min(clean.length, 24);
    for (let n = 2; n <= max; n++) tokens.add(clean.slice(0, n));
  };

  const addWords = (value: string) => {
    value
      .split(/[\s'’.-]+/)
      .filter(Boolean)
      .forEach(addPrefixes);
  };

  addWords(input.firstName);
  addWords(input.lastName);
  addPrefixes(input.participantId);

  if (input.phone) {
    const digits = input.phone.replace(/\D/g, "");
    addPrefixes(digits);
    if (digits.startsWith("234")) addPrefixes("0" + digits.slice(3));
  }

  return Array.from(tokens);
}

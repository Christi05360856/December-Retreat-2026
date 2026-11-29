import { createHash } from "node:crypto";
import { getDb } from "@/lib/firebase-admin";

/* The visitor's IP address, as given by Vercel. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || request.headers.get("x-real-ip") || "unknown";
}

/*
  Counts how often something happens inside a time window.
  Returns true if the action is allowed, false if the limit is reached.
  The key is hashed, so no IP address or email is stored in the database.
  "expireAt" lets you add a Firestore TTL policy to clean old records.
*/
export async function allowAction(
  name: string,
  id: string,
  limit: number,
  windowSeconds: number
): Promise<boolean> {
  const db = getDb();
  const key = createHash("sha256").update(`${name}|${id}`).digest("hex");
  const ref = db.collection("rateLimits").doc(key);
  const now = Date.now();
  const windowMs = windowSeconds * 1000;

  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const data = snap.data();
    const start = typeof data?.windowStart === "number" ? data.windowStart : 0;
    const count = Number(data?.count ?? 0);

    if (!snap.exists || now - start >= windowMs) {
      tx.set(ref, {
        windowStart: now,
        count: 1,
        expireAt: new Date(now + windowMs * 2),
      });
      return true;
    }
    if (count >= limit) return false;
    tx.update(ref, { count: count + 1 });
    return true;
  });
}

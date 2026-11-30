import { createHash, randomBytes } from "node:crypto";
import { FieldValue, type Timestamp } from "firebase-admin/firestore";
import { getDb } from "@/lib/firebase-admin";
import { normalizePhone } from "@/lib/validation";
import {
  SUPPORT_INACTIVITY_HOURS,
  type MessageFrom,
  type SupportMessage,
  type SupportTicket,
  type TicketStatus,
} from "@/lib/support-types";

export type {
  MessageFrom,
  SupportMessage,
  SupportTicket,
  TicketStatus,
} from "@/lib/support-types";
export {
  SUPPORT_INACTIVITY_HOURS,
  SUPPORT_SESSION_STORAGE_KEY,
  statusLabel,
} from "@/lib/support-types";

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function toIso(value: unknown): string | null {
  if (!value) return null;
  if (typeof (value as Timestamp).toDate === "function") {
    return (value as Timestamp).toDate().toISOString();
  }
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string") return value;
  return null;
}

export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function generateTicketId(): string {
  const part = randomBytes(4).toString("hex").toUpperCase();
  return `TKT-${part}`;
}

export function sanitizeMessage(raw: string): string | null {
  const body = raw.replace(/\r\n/g, "\n").trim();
  if (!body) return null;
  if (body.length > 2000) return null;
  return body;
}

export function parseContactInput(emailRaw: string, phoneRaw: string): {
  email: string | null;
  phone: string | null;
  error?: string;
} {
  const emailTrim = emailRaw.trim().toLowerCase();
  const phoneTrim = phoneRaw.trim();

  let email: string | null = null;
  let phone: string | null = null;

  if (emailTrim) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim) || emailTrim.length > 120) {
      return { email: null, phone: null, error: "Enter a valid email address." };
    }
    email = emailTrim;
  }

  if (phoneTrim) {
    const normalized = normalizePhone(phoneTrim);
    if (!normalized) {
      return {
        email: null,
        phone: null,
        error: "Enter a valid phone number, e.g. 08012345678.",
      };
    }
    phone = normalized;
  }

  if (!email && !phone) {
    return {
      email: null,
      phone: null,
      error: "Provide an email address or a phone number.",
    };
  }

  return { email, phone };
}

function ticketFromDoc(
  id: string,
  data: FirebaseFirestore.DocumentData
): SupportTicket {
  return {
    ticketId: id,
    email: String(data.email ?? ""),
    phone: String(data.phone ?? ""),
    status: (data.status as TicketStatus) || "closed",
    createdAt: toIso(data.createdAt),
    lastMessageAt: toIso(data.lastMessageAt),
    expiresAt: toIso(data.expiresAt),
    closedAt: toIso(data.closedAt),
    closedBy: data.closedBy ? String(data.closedBy) : null,
    lastMessagePreview: String(data.lastMessagePreview ?? ""),
    lastMessageFrom: (data.lastMessageFrom as MessageFrom) || null,
    messageCount: Number(data.messageCount ?? 0),
  };
}

function isExpired(expiresAt: unknown): boolean {
  const iso = toIso(expiresAt);
  if (!iso) return false;
  return Date.now() > new Date(iso).getTime();
}

export async function enforceExpiry(
  ticketId: string
): Promise<SupportTicket | null> {
  const db = getDb();
  const ref = db.collection("supportTickets").doc(ticketId);
  const snap = await ref.get();
  if (!snap.exists) return null;

  const data = snap.data()!;
  if (data.status === "closed") return ticketFromDoc(ticketId, data);

  if (isExpired(data.expiresAt)) {
    await ref.update({
      status: "closed",
      closedAt: FieldValue.serverTimestamp(),
      closedBy: "system:inactivity",
    });
    const refreshed = await ref.get();
    return ticketFromDoc(ticketId, refreshed.data()!);
  }

  return ticketFromDoc(ticketId, data);
}

export async function createTicket(input: {
  email: string | null;
  phone: string | null;
  sessionToken: string;
  firstMessage?: string | null;
}): Promise<{ ticket: SupportTicket; sessionToken: string }> {
  const db = getDb();
  const ticketId = generateTicketId();
  const sessionHash = hashToken(input.sessionToken);
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + SUPPORT_INACTIVITY_HOURS * 60 * 60 * 1000
  );

  const firstBody = input.firstMessage
    ? sanitizeMessage(input.firstMessage)
    : null;

  const doc: Record<string, unknown> = {
    email: input.email ?? "",
    phone: input.phone ?? "",
    sessionTokenHash: sessionHash,
    status: "new",
    createdAt: FieldValue.serverTimestamp(),
    lastMessageAt: firstBody ? FieldValue.serverTimestamp() : null,
    expiresAt,
    closedAt: null,
    closedBy: null,
    lastMessagePreview: firstBody ? firstBody.slice(0, 120) : "",
    lastMessageFrom: firstBody ? "participant" : null,
    messageCount: firstBody ? 1 : 0,
  };

  const ref = db.collection("supportTickets").doc(ticketId);
  await ref.set(doc);

  if (firstBody) {
    await ref.collection("messages").add({
      from: "participant",
      body: firstBody,
      createdAt: FieldValue.serverTimestamp(),
      adminEmail: null,
    });
  }

  const snap = await ref.get();
  return {
    ticket: ticketFromDoc(ticketId, snap.data()!),
    sessionToken: input.sessionToken,
  };
}

export async function getTicketForSession(
  ticketId: string,
  sessionToken: string
): Promise<SupportTicket | null> {
  const ticket = await enforceExpiry(ticketId);
  if (!ticket) return null;

  const snap = await getDb().collection("supportTickets").doc(ticketId).get();
  if (!snap.exists) return null;
  const data = snap.data()!;
  if (data.sessionTokenHash !== hashToken(sessionToken)) return null;
  return ticketFromDoc(ticketId, data);
}

export async function findActiveTicketForSession(
  sessionToken: string
): Promise<SupportTicket | null> {
  const hash = hashToken(sessionToken);
  const snap = await getDb()
    .collection("supportTickets")
    .where("sessionTokenHash", "==", hash)
    .where("status", "in", ["new", "open", "awaiting_participant"])
    .limit(5)
    .get();

  if (snap.empty) return null;

  const sorted = snap.docs.sort((a, b) => {
    const aAt = toIso(a.data().createdAt) ?? "";
    const bAt = toIso(b.data().createdAt) ?? "";
    return bAt.localeCompare(aAt);
  });

  for (const doc of sorted) {
    const ticket = await enforceExpiry(doc.id);
    if (ticket && ticket.status !== "closed") {
      return ticket;
    }
  }
  return null;
}

export async function listMessages(
  ticketId: string
): Promise<SupportMessage[]> {
  const snap = await getDb()
    .collection("supportTickets")
    .doc(ticketId)
    .collection("messages")
    .orderBy("createdAt", "asc")
    .limit(200)
    .get();

  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      from: (data.from as MessageFrom) || "participant",
      body: String(data.body ?? ""),
      createdAt: toIso(data.createdAt),
      adminEmail: data.adminEmail ? String(data.adminEmail) : null,
    };
  });
}

export async function addParticipantMessage(
  ticketId: string,
  sessionToken: string,
  rawBody: string
): Promise<
  | { ticket: SupportTicket; message: SupportMessage }
  | { error: string; status: number }
> {
  const body = sanitizeMessage(rawBody);
  if (!body) {
    return { error: "Message cannot be empty or is too long.", status: 422 };
  }

  const ticket = await getTicketForSession(ticketId, sessionToken);
  if (!ticket) {
    return { error: "Conversation not found.", status: 404 };
  }
  if (ticket.status === "closed") {
    return {
      error: "This conversation has expired. Please start a new one.",
      status: 410,
    };
  }

  const db = getDb();
  const ref = db.collection("supportTickets").doc(ticketId);
  const expiresAt = new Date(
    Date.now() + SUPPORT_INACTIVITY_HOURS * 60 * 60 * 1000
  );

  const msgRef = await ref.collection("messages").add({
    from: "participant",
    body,
    createdAt: FieldValue.serverTimestamp(),
    adminEmail: null,
  });

  await ref.update({
    status: ticket.status === "new" ? "new" : "open",
    lastMessageAt: FieldValue.serverTimestamp(),
    expiresAt,
    lastMessagePreview: body.slice(0, 120),
    lastMessageFrom: "participant",
    messageCount: FieldValue.increment(1),
  });

  const updated = await ref.get();
  const msgSnap = await msgRef.get();
  const msgData = msgSnap.data()!;

  return {
    ticket: ticketFromDoc(ticketId, updated.data()!),
    message: {
      id: msgRef.id,
      from: "participant",
      body,
      createdAt: toIso(msgData.createdAt),
      adminEmail: null,
    },
  };
}

export async function addAdminMessage(
  ticketId: string,
  adminEmail: string,
  rawBody: string
): Promise<
  | { ticket: SupportTicket; message: SupportMessage }
  | { error: string; status: number }
> {
  const body = sanitizeMessage(rawBody);
  if (!body) {
    return { error: "Message cannot be empty or is too long.", status: 422 };
  }

  const ticket = await enforceExpiry(ticketId);
  if (!ticket) {
    return { error: "Ticket not found.", status: 404 };
  }
  if (ticket.status === "closed") {
    return { error: "This ticket is closed.", status: 410 };
  }

  const db = getDb();
  const ref = db.collection("supportTickets").doc(ticketId);
  const expiresAt = new Date(
    Date.now() + SUPPORT_INACTIVITY_HOURS * 60 * 60 * 1000
  );

  const msgRef = await ref.collection("messages").add({
    from: "admin",
    body,
    createdAt: FieldValue.serverTimestamp(),
    adminEmail,
  });

  await ref.update({
    status: "awaiting_participant",
    lastMessageAt: FieldValue.serverTimestamp(),
    expiresAt,
    lastMessagePreview: body.slice(0, 120),
    lastMessageFrom: "admin",
    messageCount: FieldValue.increment(1),
  });

  const updated = await ref.get();
  const msgSnap = await msgRef.get();
  const msgData = msgSnap.data()!;

  return {
    ticket: ticketFromDoc(ticketId, updated.data()!),
    message: {
      id: msgRef.id,
      from: "admin",
      body,
      createdAt: toIso(msgData.createdAt),
      adminEmail,
    },
  };
}

export async function closeTicket(
  ticketId: string,
  closedBy: string
): Promise<SupportTicket | null> {
  const db = getDb();
  const ref = db.collection("supportTickets").doc(ticketId);
  const snap = await ref.get();
  if (!snap.exists) return null;

  await ref.update({
    status: "closed",
    closedAt: FieldValue.serverTimestamp(),
    closedBy,
  });

  const refreshed = await ref.get();
  return ticketFromDoc(ticketId, refreshed.data()!);
}

export async function listTickets(options?: {
  status?: TicketStatus | "all";
  query?: string;
  limit?: number;
}): Promise<SupportTicket[]> {
  const db = getDb();
  const limit = Math.min(options?.limit ?? 100, 200);
  let snap;

  if (options?.status && options.status !== "all") {
    snap = await db
      .collection("supportTickets")
      .where("status", "==", options.status)
      .orderBy("lastMessageAt", "desc")
      .limit(limit)
      .get()
      .catch(async () => {
        return db
          .collection("supportTickets")
          .where("status", "==", options.status)
          .limit(limit)
          .get();
      });
  } else {
    snap = await db
      .collection("supportTickets")
      .orderBy("createdAt", "desc")
      .limit(limit)
      .get();
  }

  let tickets = snap.docs.map((d) => ticketFromDoc(d.id, d.data()));

  tickets = await Promise.all(
    tickets.map(async (t) => {
      if (t.status === "closed") return t;
      if (t.expiresAt && Date.now() > new Date(t.expiresAt).getTime()) {
        const updated = await enforceExpiry(t.ticketId);
        return updated ?? t;
      }
      return t;
    })
  );

  const q = options?.query?.trim().toLowerCase();
  if (q) {
    tickets = tickets.filter(
      (t) =>
        t.ticketId.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.phone.includes(q) ||
        t.phone.replace(/^\+234/, "0").includes(q)
    );
  }

  return tickets;
}

export async function getTicketById(
  ticketId: string
): Promise<SupportTicket | null> {
  return enforceExpiry(ticketId);
}

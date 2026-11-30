export const SUPPORT_INACTIVITY_HOURS = 12;
export const SUPPORT_SESSION_STORAGE_KEY = "lcdai_support_session";

export type TicketStatus =
  | "new"
  | "open"
  | "awaiting_participant"
  | "closed";

export type MessageFrom = "participant" | "admin";

export interface SupportTicket {
  ticketId: string;
  email: string;
  phone: string;
  status: TicketStatus;
  createdAt: string | null;
  lastMessageAt: string | null;
  expiresAt: string | null;
  closedAt: string | null;
  closedBy: string | null;
  lastMessagePreview: string;
  lastMessageFrom: MessageFrom | null;
  messageCount: number;
}

export interface SupportMessage {
  id: string;
  from: MessageFrom;
  body: string;
  createdAt: string | null;
  adminEmail: string | null;
}

export function statusLabel(status: TicketStatus): string {
  switch (status) {
    case "new":
      return "New";
    case "open":
      return "Open";
    case "awaiting_participant":
      return "Awaiting participant";
    case "closed":
      return "Closed";
    default:
      return status;
  }
}

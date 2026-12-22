import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/firebase-admin";

/*
  Workforce ID tags. Admin only.
  The photo is resized to a small JPEG in the browser (about 30 KB) and kept
  inside the tag's own document, so no extra Firebase service is needed.
*/

export const TAGS = "workforceTags";
export const MAX_PHOTO_BYTES = 150_000;
export const MAX_PRINT = 90;

export interface WorkforceTag {
  id: string;
  tagNo: string;
  name: string;
  dept: string;
  post: string;
  photoVersion: number;
  createdAt: number;
}

export class TagError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "TagError";
  }
}

const clean = (max: number, label: string, required: boolean) =>
  z
    .string()
    .trim()
    .max(max, `${label} is too long.`)
    .transform((v) => v.replace(/\s+/g, " "))
    .refine((v) => !required || v.length > 0, `${label} is required.`);

const photoField = z
  .string()
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, "The photo is not valid.");

export const createTagSchema = z.object({
  name: clean(60, "Name", true),
  dept: clean(40, "Department", true),
  post: clean(40, "Post", false),
  photo: photoField,
});

export const updateTagSchema = z.object({
  name: clean(60, "Name", true),
  dept: clean(40, "Department", true),
  post: clean(40, "Post", false),
  photo: photoField.optional(),
});

/* Turns the data URL into base64 and checks it really is a small JPEG. */
export function readPhoto(dataUrl: string): string {
  const base64 = dataUrl.slice("data:image/jpeg;base64,".length);
  const bytes = Buffer.from(base64, "base64");
  if (bytes.length < 500 || bytes.length > MAX_PHOTO_BYTES) {
    throw new TagError(422, "The photo is too large or too small. Please try again.");
  }
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
    throw new TagError(422, "The photo is not a valid picture.");
  }
  return base64;
}

function toTag(id: string, d: FirebaseFirestore.DocumentData): WorkforceTag {
  return {
    id,
    tagNo: String(d.tagNo ?? ""),
    name: String(d.name ?? ""),
    dept: String(d.dept ?? ""),
    post: String(d.post ?? ""),
    photoVersion: Number(d.photoVersion ?? 0),
    createdAt: Number(d.createdAtMs ?? 0),
  };
}

/* The list never loads the photos themselves; they are fetched one by one. */
export async function listTags(): Promise<WorkforceTag[]> {
  const snap = await getDb()
    .collection(TAGS)
    .select("tagNo", "name", "dept", "post", "photoVersion", "createdAtMs")
    .get();
  return snap.docs
    .map((d) => toTag(d.id, d.data()))
    .sort((a, b) => a.tagNo.localeCompare(b.tagNo, undefined, { numeric: true }));
}

export async function getTagsByIds(ids: string[]): Promise<WorkforceTag[]> {
  const db = getDb();
  const refs = ids.map((id) => db.collection(TAGS).doc(id));
  if (refs.length === 0) return [];
  const snaps = await db.getAll(...refs, {
    fieldMask: ["tagNo", "name", "dept", "post", "photoVersion", "createdAtMs"],
  });
  const found = new Map<string, WorkforceTag>();
  for (const s of snaps) if (s.exists) found.set(s.id, toTag(s.id, s.data()!));
  /* Keep the order the admin chose. */
  return ids.flatMap((id) => (found.has(id) ? [found.get(id)!] : []));
}

export async function getPhoto(id: string): Promise<Buffer | null> {
  const snap = await getDb().collection(TAGS).doc(id).get();
  const photo = snap.data()?.photo;
  return typeof photo === "string" ? Buffer.from(photo, "base64") : null;
}

export async function createTag(input: {
  name: string;
  dept: string;
  post: string;
  photo: string;
  actor: { uid: string; email: string };
}): Promise<WorkforceTag> {
  const db = getDb();
  const photo = readPhoto(input.photo);
  const counterRef = db.collection("counters").doc("workforceTags");
  const ref = db.collection(TAGS).doc();
  const now = Date.now();

  const tagNo = await db.runTransaction(async (tx) => {
    const c = await tx.get(counterRef);
    const next = Number(c.data()?.next ?? 1);
    const no = `WF-${String(next).padStart(3, "0")}`;
    tx.set(counterRef, { next: next + 1 }, { merge: true });
    tx.set(ref, {
      tagNo: no,
      name: input.name,
      dept: input.dept,
      post: input.post,
      photo,
      photoVersion: now,
      createdAtMs: now,
      createdAt: FieldValue.serverTimestamp(),
      createdBy: input.actor.email,
    });
    return no;
  });

  await writeAudit({
    adminEmail: input.actor.email,
    adminUid: input.actor.uid,
    action: "tag.create",
    targetType: "workforceTag",
    targetId: tagNo,
    summary: "Added a workforce tag",
  }).catch(() => undefined);

  return {
    id: ref.id,
    tagNo,
    name: input.name,
    dept: input.dept,
    post: input.post,
    photoVersion: now,
    createdAt: now,
  };
}

export async function updateTag(input: {
  id: string;
  name: string;
  dept: string;
  post: string;
  photo?: string;
  actor: { uid: string; email: string };
}): Promise<void> {
  const ref = getDb().collection(TAGS).doc(input.id);
  const snap = await ref.get();
  if (!snap.exists) throw new TagError(404, "This tag no longer exists.");

  const patch: Record<string, unknown> = {
    name: input.name,
    dept: input.dept,
    post: input.post,
    updatedAt: FieldValue.serverTimestamp(),
    updatedBy: input.actor.email,
  };
  if (input.photo) {
    patch.photo = readPhoto(input.photo);
    patch.photoVersion = Date.now();
  }
  await ref.update(patch);

  await writeAudit({
    adminEmail: input.actor.email,
    adminUid: input.actor.uid,
    action: "tag.edit",
    targetType: "workforceTag",
    targetId: String(snap.data()?.tagNo ?? input.id),
    summary: input.photo ? "Edited a workforce tag and photo" : "Edited a workforce tag",
  }).catch(() => undefined);
}

export async function deleteTag(input: {
  id: string;
  actor: { uid: string; email: string };
}): Promise<void> {
  const ref = getDb().collection(TAGS).doc(input.id);
  const snap = await ref.get();
  if (!snap.exists) return;
  await ref.delete();
  await writeAudit({
    adminEmail: input.actor.email,
    adminUid: input.actor.uid,
    action: "tag.delete",
    targetType: "workforceTag",
    targetId: String(snap.data()?.tagNo ?? input.id),
    summary: "Deleted a workforce tag",
  }).catch(() => undefined);
}

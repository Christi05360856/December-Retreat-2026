"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { TagFront } from "@/components/admin/WorkforceTag";
import type { WorkforceTag } from "@/lib/workforce";

/* Size of the picture saved for each worker. 4:5, matching the tag's photo box. */
const OUT_W = 312;
const OUT_H = 400;
const PREVIEW_W = 152;
const PREVIEW_H = 196;
const MAX_PRINT = 90;

interface Loaded {
  source: CanvasImageSource;
  w: number;
  h: number;
}

async function loadImage(file: File): Promise<Loaded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, w: bmp.width, h: bmp.height };
    } catch {
      /* fall through to the <img> route */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { source: img, w: img.naturalWidth, h: img.naturalHeight };
  } finally {
    /* The decoded image stays usable after the address is released. */
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

/* Draws the picture so it covers the frame, then applies zoom and drag. */
function draw(
  canvas: HTMLCanvasElement,
  img: Loaded,
  outW: number,
  outH: number,
  zoom: number,
  fx: number,
  fy: number
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  canvas.width = outW;
  canvas.height = outH;
  ctx.fillStyle = "#f8e9c8";
  ctx.fillRect(0, 0, outW, outH);
  const cover = Math.max(outW / img.w, outH / img.h);
  const s = cover * zoom;
  const dw = img.w * s;
  const dh = img.h * s;
  /* fx, fy are 0..1: where in the spare room the picture sits. */
  const dx = -(dw - outW) * fx;
  const dy = -(dh - outH) * fy;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img.source, dx, dy, dw, dh);
}

export function TagsView({ tags }: { tags: WorkforceTag[] }) {
  const router = useRouter();

  /* ----- form ----- */
  const [editing, setEditing] = useState<WorkforceTag | null>(null);
  const [name, setName] = useState("");
  const [dept, setDept] = useState("");
  const [post, setPost] = useState("");
  const [img, setImg] = useState<Loaded | null>(null);
  const [zoom, setZoom] = useState(1);
  const [fx, setFx] = useState(0.5);
  const [fy, setFy] = useState(0.5);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const drag = useRef<{ x: number; y: number; fx: number; fy: number } | null>(null);
  const formRef = useRef<HTMLElement>(null);

  /* ----- list ----- */
  const [query, setQuery] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [toDelete, setToDelete] = useState<WorkforceTag | null>(null);

  const depts = useMemo(
    () => Array.from(new Set(tags.map((t) => t.dept))).sort((a, b) => a.localeCompare(b)),
    [tags]
  );

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tags.filter(
      (t) =>
        (!deptFilter || t.dept === deptFilter) &&
        (!q ||
          t.name.toLowerCase().includes(q) ||
          t.tagNo.toLowerCase().includes(q) ||
          t.post.toLowerCase().includes(q))
    );
  }, [tags, query, deptFilter]);

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !img) {
      setPreviewUrl(null);
      return;
    }
    draw(canvas, img, PREVIEW_W * 2, PREVIEW_H * 2, zoom, fx, fy);
    setPreviewUrl(canvas.toDataURL("image/jpeg", 0.8));
  }, [img, zoom, fx, fy]);

  function resetForm() {
    setEditing(null);
    setName("");
    setDept("");
    setPost("");
    setImg(null);
    setZoom(1);
    setFx(0.5);
    setFy(0.5);
    setError(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function startEdit(tag: WorkforceTag) {
    resetForm();
    setEditing(tag);
    setName(tag.name);
    setDept(tag.dept);
    setPost(tag.post);
    setNotice(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError("Please choose a picture (JPG or PNG).");
      return;
    }
    try {
      const loaded = await loadImage(file);
      if (loaded.w < 200 || loaded.h < 200) {
        setError("This picture is too small and would look blurry. Choose a bigger one.");
        return;
      }
      setImg(loaded);
      setZoom(1);
      setFx(0.5);
      setFy(0.5);
    } catch {
      setError("We could not open that picture. Try a JPG or PNG.");
    }
  }

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!img) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      drag.current = { x: e.clientX, y: e.clientY, fx, fy };
    },
    [img, fx, fy]
  );

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || !img) return;
    const cover = Math.max(PREVIEW_W / img.w, PREVIEW_H / img.h);
    const dw = img.w * cover * zoom;
    const dh = img.h * cover * zoom;
    const roomX = dw - PREVIEW_W;
    const roomY = dh - PREVIEW_H;
    /* Dragging right moves the picture right, so the visible part moves left. */
    if (roomX > 0.5) setFx(Math.min(1, Math.max(0, d.fx - (e.clientX - d.x) / roomX)));
    if (roomY > 0.5) setFy(Math.min(1, Math.max(0, d.fy - (e.clientY - d.y) / roomY)));
  }

  function onPointerUp() {
    drag.current = null;
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setNotice(null);

    if (!name.trim()) return setError("Enter the worker's name.");
    if (!dept.trim()) return setError("Enter the department.");
    if (!editing && !img) return setError("Add a clear photo of the worker.");

    let photo: string | undefined;
    if (img) {
      const out = document.createElement("canvas");
      draw(out, img, OUT_W, OUT_H, zoom, fx, fy);
      photo = out.toDataURL("image/jpeg", 0.85);
    }

    setBusy(true);
    try {
      const response = await fetch(editing ? `/api/admin/tags/${editing.id}` : "/api/admin/tags", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, dept, post, ...(photo ? { photo } : {}) }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        tag?: { tagNo: string };
      } | null;
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.ok && data?.ok) {
        setNotice(
          editing
            ? `Saved changes to ${editing.tagNo}.`
            : `Added ${name.trim()} as ${data.tag?.tagNo ?? "a new tag"}.`
        );
        /* Keep the department so a whole team can be added quickly. */
        const keepDept = dept;
        const keepPost = post;
        const wasEditing = !!editing;
        resetForm();
        if (!wasEditing) {
          setDept(keepDept);
          setPost(keepPost);
        }
        router.refresh();
      } else {
        setError(data?.error ?? "We could not save this. Please try again.");
      }
    } catch {
      setError("Network problem. Nothing was saved. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(tag: WorkforceTag) {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/tags/${tag.id}`, { method: "DELETE" });
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (response.ok) {
        setSelected((s) => {
          const n = new Set(s);
          n.delete(tag.id);
          return n;
        });
        if (editing?.id === tag.id) resetForm();
        setNotice(`Deleted ${tag.tagNo}.`);
        router.refresh();
      } else {
        setError("We could not delete this. Please try again.");
      }
    } catch {
      setError("Network problem. Nothing was deleted.");
    } finally {
      setBusy(false);
      setToDelete(null);
    }
  }

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  const allShownSelected = shown.length > 0 && shown.every((t) => selected.has(t.id));
  function toggleAllShown() {
    setSelected((s) => {
      const n = new Set(s);
      if (allShownSelected) shown.forEach((t) => n.delete(t.id));
      else shown.forEach((t) => n.add(t.id));
      return n;
    });
  }

  /* Print in the order shown on screen. */
  const printIds = tags.filter((t) => selected.has(t.id)).map((t) => t.id);
  const tooMany = printIds.length > MAX_PRINT;

  const liveTag = {
    tagNo: editing?.tagNo ?? "WF-—",
    name: name.trim() || "Full name",
    dept: dept.trim() || "Department",
    post: post.trim(),
    photoSrc:
      previewUrl ?? (editing ? `/api/admin/tags/${editing.id}/photo?v=${editing.photoVersion}` : null),
  };

  return (
    <>
      <h1 className="ad-h1">Workforce tags</h1>
      <p className="ad-sub">
        Add each worker with a clear photo, then print the tags on A4 sheets of nine.
        Only you and other admins can see these photos.
      </p>

      <section className="ad-panel" ref={formRef}>
        <h2>{editing ? `Edit ${editing.tagNo}` : "Add a worker"}</h2>
        <form onSubmit={save} noValidate>
          <div className="wt-formgrid">
            <div>
              <div
                className="wt-crop"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                aria-label="Photo frame. Drag to position the face."
              >
                <canvas
                  ref={previewRef}
                  style={{ display: img ? "block" : "none" }}
                  width={PREVIEW_W * 2}
                  height={PREVIEW_H * 2}
                />
                {!img && editing && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/admin/tags/${editing.id}/photo?v=${editing.photoVersion}`}
                    alt=""
                    style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                  />
                )}
                {!img && !editing && (
                  <div className="wt-crop-empty">No photo yet. Choose one below.</div>
                )}
              </div>
              {img && (
                <input
                  className="wt-zoom"
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label="Zoom"
                />
              )}
              <p className="ad-muted" style={{ fontSize: 12, margin: "6px 0 8px", maxWidth: 156 }}>
                {img
                  ? "Drag to place the face. Use the slider to zoom."
                  : editing
                    ? "Choose a new photo only if you want to replace this one."
                    : "Face the camera, plain background, head and shoulders."}
              </p>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={(e) => onFile(e.target.files?.[0])}
                style={{ fontSize: 13, maxWidth: 200 }}
              />
            </div>

            <div className="wt-fields">
              <div>
                <label htmlFor="wt-name">Full name</label>
                <input
                  id="wt-name"
                  className="ad-input"
                  value={name}
                  maxLength={60}
                  autoComplete="off"
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="wt-dept">Department</label>
                <input
                  id="wt-dept"
                  className="ad-input"
                  list="wt-depts"
                  value={dept}
                  maxLength={40}
                  autoComplete="off"
                  placeholder="e.g. Media, Ushering, Protocol"
                  onChange={(e) => setDept(e.target.value)}
                />
                <datalist id="wt-depts">
                  {depts.map((d) => (
                    <option key={d} value={d} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor="wt-post">Post (optional)</label>
                <input
                  id="wt-post"
                  className="ad-input"
                  value={post}
                  maxLength={40}
                  autoComplete="off"
                  placeholder="e.g. Head, Assistant, Member"
                  onChange={(e) => setPost(e.target.value)}
                />
              </div>

              {error && (
                <p role="alert" className="ad-error" style={{ margin: 0 }}>
                  {error}
                </p>
              )}
              {notice && (
                <p role="status" className="ad-ok" style={{ margin: 0 }}>
                  {notice}
                </p>
              )}

              <div className="wt-actions">
                <button type="submit" className="ad-btn" disabled={busy}>
                  {busy ? "Saving…" : editing ? "Save changes" : "Add worker"}
                </button>
                {(editing || img || name || dept || post) && (
                  <button type="button" className="ad-btn ad-btn--outline" onClick={resetForm} disabled={busy}>
                    {editing ? "Cancel" : "Clear"}
                  </button>
                )}
              </div>
            </div>
          </div>

          <p className="ad-muted" style={{ margin: "16px 0 6px", fontSize: 13 }}>
            How the tag will look
          </p>
          <div style={{ overflowX: "auto" }}>
            <div style={{ width: 204, boxShadow: "0 2px 12px rgba(74,10,18,.25)" }}>
              <TagFront tag={liveTag} />
            </div>
          </div>
        </form>
      </section>

      <section className="ad-panel">
        <h2>
          Everyone ({tags.length})
        </h2>

        <div className="ad-filters" style={{ marginBottom: 8 }}>
          <div className="ad-field ad-field--wide">
            <label htmlFor="wt-q">Search</label>
            <input
              id="wt-q"
              className="ad-input"
              value={query}
              placeholder="Name, number or post"
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="ad-field">
            <label htmlFor="wt-df">Department</label>
            <select
              id="wt-df"
              className="ad-input"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
            >
              <option value="">All</option>
              {depts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="wt-selbar">
          <button type="button" className="ad-btn ad-btn--outline" onClick={toggleAllShown} disabled={shown.length === 0}>
            {allShownSelected ? "Untick all shown" : "Tick all shown"}
          </button>
          {printIds.length > 0 && !tooMany ? (
            <Link className="ad-btn" href={`/admin/tags/print?ids=${printIds.join(",")}`}>
              Print {printIds.length} {printIds.length === 1 ? "tag" : "tags"}
            </Link>
          ) : (
            <button type="button" className="ad-btn" disabled>
              Print selected
            </button>
          )}
          <span>
            {tooMany
              ? `Choose at most ${MAX_PRINT} at a time.`
              : printIds.length === 0
                ? "Tick the people to print (9 fit on one A4 sheet)."
                : `${printIds.length} ticked`}
          </span>
        </div>

        {tags.length === 0 ? (
          <p className="ad-empty">No tags yet. Add the first worker above.</p>
        ) : shown.length === 0 ? (
          <p className="ad-empty">No one matches that search.</p>
        ) : (
          <div className="ad-table-wrap">
            <table className="ad-table">
              <thead>
                <tr>
                  <th scope="col">Print</th>
                  <th scope="col">Photo</th>
                  <th scope="col">No.</th>
                  <th scope="col">Name</th>
                  <th scope="col">Dept.</th>
                  <th scope="col">Post</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selected.has(t.id)}
                        onChange={() => toggle(t.id)}
                        aria-label={`Print ${t.name}`}
                        style={{ width: 20, height: 20 }}
                      />
                    </td>
                    <td>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        className="wt-thumb"
                        src={`/api/admin/tags/${t.id}/photo?v=${t.photoVersion}`}
                        alt=""
                        loading="lazy"
                      />
                    </td>
                    <td>{t.tagNo}</td>
                    <td>{t.name}</td>
                    <td>{t.dept}</td>
                    <td>{t.post || "—"}</td>
                    <td>
                      <span style={{ display: "inline-flex", gap: 8 }}>
                        <button type="button" className="ad-btn ad-btn--outline" onClick={() => startEdit(t)} disabled={busy}>
                          Edit
                        </button>
                        <button type="button" className="ad-btn ad-btn--outline" onClick={() => setToDelete(t)} disabled={busy}>
                          Delete
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {toDelete && (
        <DeleteDialog tag={toDelete} busy={busy} onCancel={() => setToDelete(null)} onConfirm={() => remove(toDelete)} />
      )}
    </>
  );
}

function DeleteDialog(props: {
  tag: WorkforceTag;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmDialog
      open
      danger
      title="Delete this tag?"
      message={`${props.tag.name} (${props.tag.tagNo}) and their photo will be removed. This cannot be undone.`}
      confirmLabel="Delete"
      busy={props.busy}
      onCancel={props.onCancel}
      onConfirm={props.onConfirm}
    />
  );
}

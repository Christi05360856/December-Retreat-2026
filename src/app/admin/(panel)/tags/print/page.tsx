import Link from "next/link";
import { Fragment } from "react";
import { PrintButton } from "@/components/admin/PrintButton";
import { BackSheet, FrontSheet, type TagFace } from "@/components/admin/WorkforceTag";
import { requireAdmin } from "@/lib/admin-auth";
import { MAX_PRINT, getTagsByIds } from "@/lib/workforce";

export const dynamic = "force-dynamic";

/* Hides the admin menu and sets the paper when this page is printed. */
const PRINT_CSS = `
@page { size: A4 portrait; margin: 0; }
@media print {
  html, body { background: #fff !important; }
  .ad-topbar, .ad-crumb, .ad-h1, .wt-bar, .wt-pagelabel { display: none !important; }
  .ad-main { max-width: none !important; padding: 0 !important; margin: 0 !important; }
  .wt-pages { display: block !important; overflow: visible !important; padding: 0 !important; }
  .wt-pages .wt-sheet { box-shadow: none !important; }
}
`;

export default async function PrintTagsPage({
  searchParams,
}: {
  searchParams: Promise<{ ids?: string }>;
}) {
  await requireAdmin();
  const { ids: raw } = await searchParams;
  const ids = Array.from(
    new Set(
      String(raw ?? "")
        .split(",")
        .filter((id) => /^[A-Za-z0-9]{10,40}$/.test(id))
    )
  ).slice(0, MAX_PRINT);

  const tags = await getTagsByIds(ids);
  const faces: TagFace[] = tags.map((t) => ({
    id: t.id,
    tagNo: t.tagNo,
    name: t.name,
    dept: t.dept,
    post: t.post,
    photoSrc: `/api/admin/tags/${t.id}/photo?v=${t.photoVersion}`,
  }));

  const pages: TagFace[][] = [];
  for (let i = 0; i < faces.length; i += 9) pages.push(faces.slice(i, i + 9));

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <p className="ad-crumb">
        <Link href="/admin/tags">← Back to tags</Link>
      </p>
      <h1 className="ad-h1">Print tags</h1>

      {faces.length === 0 ? (
        <p className="ad-empty">No tags selected. Go back and tick the people to print.</p>
      ) : (
        <>
          <div className="wt-bar" style={{ marginTop: 12 }}>
            <p>
              {faces.length} {faces.length === 1 ? "tag" : "tags"} on {pages.length * 2}{" "}
              {pages.length * 2 === 1 ? "page" : "pages"}. In the print window choose
              paper <b>A4</b>, scale <b>100%</b> (not “Fit to page”), and turn on{" "}
              <b>Background graphics</b>. For both sides, print double-sided and flip on the{" "}
              <b>long edge</b>, then cut along the crop marks.
            </p>
            <PrintButton />
          </div>
          <div className="wt-pages">
            {pages.map((page, i) => (
              <Fragment key={i}>
                <div>
                  <p className="wt-pagelabel">Sheet {i + 1} · fronts</p>
                  <FrontSheet tags={page} />
                </div>
                <div>
                  <p className="wt-pagelabel">Sheet {i + 1} · backs</p>
                  <BackSheet count={page.length} />
                </div>
              </Fragment>
            ))}
          </div>
        </>
      )}
    </>
  );
}

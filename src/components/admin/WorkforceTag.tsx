import "./tags.css";

/*
  The two faces of a workforce tag, and the A4 sheets they are printed on.
  Pure markup (no browser code), so the same component is used for the live
  preview, the screen and the printer.
*/

export interface TagFace {
  id?: string;
  tagNo: string;
  name: string;
  dept: string;
  post: string;
  photoSrc: string | null;
}

function nameSize(name: string): number {
  const n = name.length;
  if (n <= 18) return 10;
  if (n <= 23) return 8.5;
  if (n <= 28) return 7.5;
  return 6.5;
}

/* The department is the big banner, so it shrinks as the word gets longer. */
function deptSize(dept: string): number {
  const n = dept.length;
  if (n <= 8) return 27;
  if (n <= 11) return 22;
  if (n <= 15) return 17;
  if (n <= 20) return 13;
  return 10.5;
}

export function TagFront({ tag }: { tag: TagFace }) {
  return (
    <div className="wt-card wt-front">
      <div className="wt-head">
        <div className="wt-seal">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/logo.jpeg" alt="" />
        </div>
        <div className="wt-org">
          <div className="wt-org-name">
            Living Christ Disciples
            <br />
            Assembly Int’l
          </div>
          <div className="wt-event">
            <span>December Retreat</span>
            <span>2026</span>
          </div>
        </div>
      </div>

      <div className="wt-photo-row">
        <div className="wt-photo">
          {tag.photoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={tag.photoSrc} alt="" />
          ) : (
            <svg viewBox="0 0 82 104" width="78" height="100" aria-hidden="true" focusable="false">
              <circle cx="39" cy="40" r="15" fill="#d9c391" />
              <path d="M6 100 C6 74 22 64 39 64 C56 64 72 74 72 100 Z" fill="#d9c391" />
            </svg>
          )}
        </div>
      </div>

      <div className="wt-band">
        <span style={{ fontSize: deptSize(tag.dept) }}>{tag.dept}</span>
      </div>

      <div className="wt-lines">
        <div className="wt-line wt-line--name">
          <span className="wt-label">Name</span>
          <span className="wt-value wt-value--name" style={{ fontSize: nameSize(tag.name) }}>
            {tag.name}
          </span>
        </div>
        <div className="wt-line">
          <span className="wt-label">Dept.</span>
          <span className="wt-value">{tag.dept}</span>
        </div>
        <div className="wt-line">
          <span className="wt-label">Post</span>
          <span className="wt-value">{tag.post}</span>
        </div>
      </div>

      <div className="wt-foot">
        <b>God’s Perfect Gift</b>
        <i>Romans 6:23</i>
      </div>
    </div>
  );
}

export function TagBack() {
  return (
    <div className="wt-card wt-back">
      <div className="wt-seal">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo.jpeg" alt="" />
      </div>
      <div className="wt-title">
        <span>God’s Perfect</span>
        <span>Gift</span>
      </div>
      <div className="wt-rule" />
      <div className="wt-verse">
        <p>
          “For the wages of sin is death; but the gift of God is eternal life through Jesus
          Christ our Lord.”
        </p>
        <b>Romans 6:23</b>
      </div>
      <div className="wt-when">
        <div>
          <b>
            Thu 24 – Sun 27
            <br />
            December 2026
          </b>
          <span>Covenant Camp Ground, Olowotedo</span>
        </div>
      </div>
      <div className="wt-found">If found, please call 08102101250</div>
    </div>
  );
}

const COLS = [49, 289, 529];
const ROWS = [28, 389, 750];

function Marks() {
  const marks: { x: number; y: number; w: number; h: number }[] = [];
  for (const cy of ROWS) {
    for (const cx of COLS) {
      const x0 = cx + 6;
      const x1 = cx + 210;
      const y0 = cy + 6;
      const y1 = cy + 331;
      const corners: [number, number, number, number][] = [
        [x0, y0, -1, -1],
        [x1, y0, 1, -1],
        [x0, y1, -1, 1],
        [x1, y1, 1, 1],
      ];
      for (const [X, Y, sx, sy] of corners) {
        marks.push({ x: sx < 0 ? X - 16 : X + 8, y: Y - 0.5, w: 8, h: 1 });
        marks.push({ x: X - 0.5, y: sy < 0 ? Y - 16 : Y + 8, w: 1, h: 8 });
      }
    }
  }
  return (
    <>
      {marks.map((m, i) => (
        <div
          key={i}
          className="wt-mark"
          style={{ left: m.x, top: m.y, width: m.w, height: m.h }}
        />
      ))}
    </>
  );
}

/* Up to 9 fronts, left to right then top to bottom. */
export function FrontSheet({ tags }: { tags: TagFace[] }) {
  return (
    <div className="wt-sheet">
      {tags.map((tag, i) => (
        <div
          key={tag.id ?? i}
          className="wt-cell wt-cell--front"
          style={{ left: COLS[i % 3], top: ROWS[Math.floor(i / 3)] }}
        >
          <TagFront tag={tag} />
        </div>
      ))}
      <Marks />
    </div>
  );
}

/*
  The backs. Printed on the other side of the paper (flipped on the long edge),
  so each back sits in the mirrored column of its front. Only positions that
  have a front get a back.
*/
export function BackSheet({ count }: { count: number }) {
  return (
    <div className="wt-sheet">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="wt-cell wt-cell--back"
          style={{ left: COLS[2 - (i % 3)], top: ROWS[Math.floor(i / 3)] }}
        >
          <TagBack />
        </div>
      ))}
      <Marks />
    </div>
  );
}

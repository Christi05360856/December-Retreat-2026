"use client";

export function PrintButton() {
  return (
    <button type="button" className="ad-btn" onClick={() => window.print()}>
      Print
    </button>
  );
}

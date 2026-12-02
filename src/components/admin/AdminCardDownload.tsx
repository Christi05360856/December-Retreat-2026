"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { RegistrationCard } from "@/components/gift/RegistrationCard";
import "@/components/gift/gift.css";
import { downloadFile } from "@/lib/share";
import type { FamilyCard } from "@/lib/types";

function isAppleDevice(): boolean {
  if (typeof navigator === "undefined") return false;
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

async function renderCardPng(node: HTMLElement): Promise<Blob> {
  const options = {
    cacheBust: true,
    pixelRatio: 3,
    backgroundColor: "#4A0A12",
  };
  if (isAppleDevice()) {
    try {
      await toPng(node, options);
    } catch {
      // Warm-up pass for Safari/WebKit
    }
  }
  const dataUrl = await toPng(node, options);
  const response = await fetch(dataUrl);
  return response.blob();
}

export function AdminCardDownload({ card }: { card: FamilyCard }) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const mainId = card.familyId ?? card.guardian.participantId;
  const fileName = `${mainId.replace(/[^A-Za-z0-9_-]/g, "")}-retreat-card.png`;

  async function download() {
    if (busy) return;
    setBusy(true);
    setStatus(null);
    try {
      const node = cardRef.current;
      if (!node) throw new Error("Card not ready");
      const blob = await renderCardPng(node);
      const file = new File([blob], fileName, { type: "image/png" });
      downloadFile(file);
      setStatus("Card saved. You can print it or share it with the media team.");
    } catch {
      setStatus("Could not generate the card. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="ad-panel">
      <h2>Registration card</h2>
      <p className="ad-sub" style={{ marginBottom: 12 }}>
        Download the same card the participant sees after registration. Use it
        for print or content creation.
      </p>

      <div
        style={{
          display: "flex",
          justifyContent: "center",
          padding: "12px 0 16px",
          overflowX: "auto",
        }}
      >
        <RegistrationCard ref={cardRef} card={card} />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
        <button
          type="button"
          className="ad-btn"
          onClick={download}
          disabled={busy || card.status === "revoked"}
        >
          {busy ? "Preparing…" : "Download card (PNG)"}
        </button>
        {card.status === "revoked" && (
          <span className="ad-badge ad-badge--revoked">Registration revoked</span>
        )}
      </div>

      {status && (
        <p
          role="status"
          className={status.startsWith("Could") ? "ad-error" : "ad-ok"}
          style={{ marginTop: 10 }}
        >
          {status}
        </p>
      )}
    </section>
  );
}

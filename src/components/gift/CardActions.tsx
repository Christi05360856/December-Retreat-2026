"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { toPng } from "html-to-image";
import { Button } from "@/components/ui/Button";
import { EVENT, SOCIAL_LINKS } from "@/lib/constants";
import {
  canShareFiles,
  copyText,
  downloadFile,
  isAbortError,
} from "@/lib/share";
import type { FamilyCard } from "@/lib/types";

const FLYER_PATH = "/images/flyer-2026.jpeg";
const FLYER_NAME = "LCDAI-December-Retreat-2026-flyer.jpeg";

type Busy = "download" | "share" | "flyer" | "copy";

function isAppleDevice(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

async function renderCardPng(node: HTMLElement): Promise<Blob> {
  const options = {
    cacheBust: true,
    pixelRatio: 3,
    backgroundColor: "#FFFCF5",
  };
  if (isAppleDevice()) {
    try {
      await toPng(node, options);
    } catch {
      // Warm-up pass only.
    }
  }
  const dataUrl = await toPng(node, options);
  const response = await fetch(dataUrl);
  return response.blob();
}

function promoText(): string {
  return `Join us at the ${EVENT.title}! Theme: ${EVENT.theme} (${EVENT.scripture}). ${EVENT.dateDisplay}, ${EVENT.venueName}, ${EVENT.venueAddress}.`;
}

export function CardActions({
  card,
  cardRef,
}: {
  card: FamilyCard;
  cardRef: RefObject<HTMLDivElement | null>;
}) {
  const [busy, setBusy] = useState<Busy | null>(null);
  const [status, setStatus] = useState("");
  const cardFileRef = useRef<File | null>(null);
  const flyerFileRef = useRef<File | null>(null);

  const mainId = card.familyId ?? card.guardian.participantId;
  const cardFileName = `${mainId.replace(/[^A-Za-z0-9_-]/g, "")}-retreat-card.png`;

  const getCardFile = useCallback(async (): Promise<File> => {
    if (cardFileRef.current) return cardFileRef.current;
    const node = cardRef.current;
    if (!node) throw new Error("Card is not ready");
    const blob = await renderCardPng(node);
    const file = new File([blob], cardFileName, { type: "image/png" });
    cardFileRef.current = file;
    return file;
  }, [cardRef, cardFileName]);

  const getFlyerFile = useCallback(async (): Promise<File> => {
    if (flyerFileRef.current) return flyerFileRef.current;
    const response = await fetch(FLYER_PATH);
    if (!response.ok) throw new Error("Flyer not available");
    const blob = await response.blob();
    const file = new File([blob], FLYER_NAME, {
      type: blob.type || "image/jpeg",
    });
    flyerFileRef.current = file;
    return file;
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      getCardFile().catch(() => undefined);
      getFlyerFile().catch(() => undefined);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [getCardFile, getFlyerFile]);

  async function run(kind: Busy, task: () => Promise<string | void>) {
    if (busy) return;
    setBusy(kind);
    setStatus("");
    try {
      const message = await task();
      if (message) setStatus(message);
    } catch (error) {
      if (!isAbortError(error)) {
        setStatus("Sorry, that did not work. Please try again.");
      }
    } finally {
      setBusy(null);
    }
  }

  function handleDownload() {
    return run("download", async () => {
      const file = await getCardFile();
      downloadFile(file);
      return "Your registration card has been saved to your device.";
    });
  }

  function handleShareCard() {
    return run("share", async () => {
      const file = await getCardFile();
      if (canShareFiles(file)) {
        await navigator.share({
          files: [file],
          title: EVENT.title,
          text: `My registration for the ${EVENT.title}. ${window.location.origin}`,
        });
        return;
      }
      downloadFile(file);
      return "Sharing is not supported on this device, so your card was saved instead. You can send it from your gallery.";
    });
  }

  function handleShareFlyer() {
    return run("flyer", async () => {
      const file = await getFlyerFile();
      if (canShareFiles(file)) {
        await navigator.share({
          files: [file],
          title: EVENT.title,
          text: `${promoText()} ${window.location.origin}`,
        });
        return;
      }
      downloadFile(file);
      return "The flyer was saved to your device. You can now post it on your status.";
    });
  }

  function handleCopy() {
    return run("copy", async () => {
      const ok = await copyText(window.location.origin);
      return ok
        ? "Event link copied."
        : "Could not copy automatically. Please copy the link from your browser’s address bar.";
    });
  }

  return (
    <section
      aria-label="Registration card actions"
      className="rounded-3xl bg-ivory-50 p-5 shadow-xl sm:p-6"
    >
      <h2 className="font-display text-2xl uppercase text-burgundy-800">
        Keep it and share it
      </h2>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Button
          className="sm:col-span-2"
          onClick={handleDownload}
          disabled={busy !== null}
          aria-busy={busy === "download"}
        >
          {busy === "download"
            ? "Preparing your card…"
            : "Download Registration Card"}
        </Button>
        <Button
          variant="secondary"
          onClick={handleShareCard}
          disabled={busy !== null}
          aria-busy={busy === "share"}
        >
          {busy === "share" ? "Preparing…" : "Share Registration Card"}
        </Button>
        <Button
          variant="secondary"
          onClick={handleShareFlyer}
          disabled={busy !== null}
          aria-busy={busy === "flyer"}
        >
          {busy === "flyer" ? "Preparing…" : "Share Retreat Flyer"}
        </Button>
        <Button
          variant="secondary"
          className="sm:col-span-2"
          onClick={handleCopy}
          disabled={busy !== null}
        >
          Copy Event Link
        </Button>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mt-3 min-h-6 text-sm text-ink-700"
      >
        {status}
      </p>

      <h3 className="mt-4 text-sm font-semibold text-ink-900">
        Follow our official pages
      </h3>
      <ul className="mt-3 flex flex-wrap gap-2">
        {SOCIAL_LINKS.map((link) => (
          <li key={link.name}>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center rounded-full border-2 border-burgundy-700 px-4 py-2 text-sm font-semibold text-burgundy-800 hover:bg-burgundy-700/10"
            >
              {link.name}
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

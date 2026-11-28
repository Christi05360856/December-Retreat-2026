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
import { BRAND_COLORS, BrandIcon, UiIcon, type BrandName } from "./art";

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
    backgroundColor: "#4A0A12",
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

const PROMO_TEXT = `Join us at the ${EVENT.title}! Theme: ${EVENT.theme} (${EVENT.scripture}). ${EVENT.dateDisplay}, ${EVENT.venueName}, ${EVENT.venueAddress}.`;

export function useCardActions(
  card: FamilyCard,
  cardRef: RefObject<HTMLDivElement | null>,
  enabled: boolean
) {
  const [busy, setBusy] = useState<Busy | null>(null);
  const [status, setStatus] = useState("");
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL ?? "");
  const cardFileRef = useRef<File | null>(null);
  const flyerFileRef = useRef<File | null>(null);

  const mainId = card.familyId ?? card.guardian.participantId;
  const cardFileName = `${mainId.replace(/[^A-Za-z0-9_-]/g, "")}-retreat-card.png`;

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(""), 6000);
    return () => window.clearTimeout(timer);
  }, [status]);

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
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      getCardFile().catch(() => undefined);
      getFlyerFile().catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [enabled, getCardFile, getFlyerFile]);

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

  function download() {
    return run("download", async () => {
      const file = await getCardFile();
      downloadFile(file);
      return "Your registration card has been saved to your device.";
    });
  }

  function shareCard() {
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

  function shareFlyer() {
    return run("flyer", async () => {
      const file = await getFlyerFile();
      if (canShareFiles(file)) {
        await navigator.share({
          files: [file],
          title: EVENT.title,
          text: `${PROMO_TEXT} ${window.location.origin}`,
        });
        return;
      }
      downloadFile(file);
      return "The flyer was saved to your device. You can now post it on your status.";
    });
  }

  function copyLink() {
    return run("copy", async () => {
      const ok = await copyText(window.location.origin);
      return ok
        ? "Event link copied."
        : "Could not copy automatically. Please copy the link from your browser’s address bar.";
    });
  }

  return {
    busy,
    status,
    origin,
    download,
    shareCard,
    shareFlyer,
    copyLink,
  };
}

export type CardActionsApi = ReturnType<typeof useCardActions>;

/* ---------- Your card: download and share ---------- */

export function YourCardActions({ api }: { api: CardActionsApi }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button
        onClick={api.download}
        disabled={api.busy !== null}
        aria-busy={api.busy === "download"}
        className="gap-2 px-3"
      >
        <UiIcon name="download" className="h-5 w-5 shrink-0" />
        {api.busy === "download" ? "Preparing…" : "Download card"}
      </Button>
      <button
        type="button"
        onClick={api.shareCard}
        disabled={api.busy !== null}
        aria-busy={api.busy === "share"}
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-gold-400 px-3 py-3 text-base font-semibold text-gold-300 transition hover:bg-gold-400/10 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <UiIcon name="share" className="h-5 w-5 shrink-0" />
        {api.busy === "share" ? "Preparing…" : "Share card"}
      </button>
    </div>
  );
}

/* ---------- Spread the word: share icons ---------- */

function IconLink({
  href,
  label,
  name,
}: {
  href: string;
  label: string;
  name: BrandName;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col items-center gap-2 text-center"
      aria-label={`Share on ${label}`}
    >
      <span
        className="flex h-14 w-14 items-center justify-center rounded-full bg-ivory-50 shadow-md transition group-hover:scale-105 group-active:scale-95"
        style={{ color: BRAND_COLORS[name] }}
      >
        <BrandIcon name={name} className="h-7 w-7" />
      </span>
      <span className="text-xs font-medium text-ivory-200">{label}</span>
    </a>
  );
}

function IconAction({
  label,
  icon,
  onClick,
  disabled,
  busy,
}: {
  label: string;
  icon: "image" | "link";
  onClick: () => void;
  disabled: boolean;
  busy: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-busy={busy}
      aria-label={label}
      className="group flex flex-col items-center gap-2 text-center disabled:opacity-60"
    >
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-gold-400 text-burgundy-900 shadow-md transition group-hover:scale-105 group-active:scale-95">
        <UiIcon name={icon} className="h-6 w-6" />
      </span>
      <span className="text-xs font-medium text-ivory-200">
        {busy ? "Please wait…" : label}
      </span>
    </button>
  );
}

export function SpreadTheWord({ api }: { api: CardActionsApi }) {
  const link = encodeURIComponent(api.origin);
  const text = encodeURIComponent(
    `Join us at the ${EVENT.title}! ${EVENT.theme} (${EVENT.scripture}). ${EVENT.dateDisplay}, ${EVENT.venueName}.`
  );

  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6">
      <IconLink
        name="WhatsApp"
        label="WhatsApp"
        href={`https://wa.me/?text=${text}%20${link}`}
      />
      <IconLink
        name="Facebook"
        label="Facebook"
        href={`https://www.facebook.com/sharer/sharer.php?u=${link}`}
      />
      <IconLink
        name="Telegram"
        label="Telegram"
        href={`https://t.me/share/url?url=${link}&text=${text}`}
      />
      <IconLink
        name="X"
        label="X"
        href={`https://twitter.com/intent/tweet?text=${text}&url=${link}`}
      />
      <IconAction
        label="Flyer"
        icon="image"
        onClick={api.shareFlyer}
        disabled={api.busy !== null}
        busy={api.busy === "flyer"}
      />
      <IconAction
        label="Copy link"
        icon="link"
        onClick={api.copyLink}
        disabled={api.busy !== null}
        busy={api.busy === "copy"}
      />
    </div>
  );
}

/* ---------- Follow us: official logos ---------- */

export function FollowUs() {
  return (
    <ul className="flex flex-wrap items-start justify-center gap-x-5 gap-y-4">
      {SOCIAL_LINKS.map((link) => (
        <li key={link.name}>
          <a
            href={link.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Follow us on ${link.name}`}
            className="group flex flex-col items-center gap-2 text-center"
          >
            <span
              className="flex h-16 w-16 items-center justify-center rounded-full text-white shadow-lg ring-2 ring-gold-400/70 transition group-hover:scale-105 group-active:scale-95"
              style={{ backgroundColor: BRAND_COLORS[link.name] }}
            >
              <BrandIcon name={link.name} className="h-8 w-8" />
            </span>
            <span className="text-xs font-medium text-ivory-200">
              {link.name}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

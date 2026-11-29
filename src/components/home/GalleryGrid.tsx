"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { GalleryItem } from "@/lib/gallery";

type Variant = "flyers" | "photos";

function Chevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <polyline points={direction === "left" ? "15 18 9 12 15 6" : "9 18 15 12 9 6"} />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <line x1="6" y1="6" x2="18" y2="18" />
      <line x1="18" y1="6" x2="6" y2="18" />
    </svg>
  );
}

export function GalleryGrid({
  items,
  variant,
  label,
}: {
  items: readonly GalleryItem[];
  variant: Variant;
  label: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index !== null && !dialog.open) dialog.showModal();
    if (index === null && dialog.open) dialog.close();
  }, [index]);

  function openAt(i: number, trigger: HTMLElement) {
    triggerRef.current = trigger;
    setIndex(i);
  }

  function step(delta: number) {
    setIndex((current) =>
      current === null ? current : (current + delta + items.length) % items.length
    );
  }

  const current = index !== null ? items[index] : null;

  return (
    <>
      <ul
        className={variant === "flyers" ? "hm-flyers" : "hm-photos"}
        aria-label={label}
      >
        {items.map((item, i) => (
          <li key={item.src}>
            <button
              type="button"
              className="hm-thumb"
              aria-label={`Open: ${item.title}${item.year ? ` ${item.year}` : ""}${
                item.subtitle ? `, ${item.subtitle}` : ""
              }`}
              onClick={(e) => openAt(i, e.currentTarget)}
            >
              {variant === "flyers" ? (
                <span className="hm-flyer-box">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    sizes="(max-width: 640px) 172px, 200px"
                    className="hm-flyer-img"
                  />
                </span>
              ) : (
                <span className="hm-photo-box">
                  <Image
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    sizes="(max-width: 700px) 50vw, 33vw"
                    className="hm-photo-img"
                  />
                  <span className="hm-photo-cap">
                    <strong>{item.title}</strong>
                    {item.subtitle ? <span>{item.subtitle}</span> : null}
                  </span>
                </span>
              )}
            </button>
            {variant === "flyers" && (
              <p className="hm-flyer-cap">
                <strong>{item.year}</strong>
                <span>{item.title}</span>
                {item.subtitle ? <em>{item.subtitle}</em> : null}
              </p>
            )}
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="hm-dialog"
        aria-label={`${label} viewer`}
        onClose={() => {
          setIndex(null);
          triggerRef.current?.focus();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") step(-1);
          if (e.key === "ArrowRight") step(1);
        }}
      >
        <div
          className="hm-dialog-body"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIndex(null);
          }}
        >
          <button
            type="button"
            className="hm-icon-btn hm-dialog-close"
            aria-label="Close"
            onClick={() => setIndex(null)}
          >
            <CloseIcon />
          </button>

          {current && (
            <figure className="hm-dialog-figure">
              <Image
                src={current.src}
                alt={current.alt}
                width={current.width}
                height={current.height}
                sizes="100vw"
                className="hm-dialog-img"
              />
              <figcaption className="hm-dialog-caption">
                <strong>
                  {current.year ? `${current.year} · ` : ""}
                  {current.title}
                </strong>
                {current.subtitle ? <span>{current.subtitle}</span> : null}
              </figcaption>
            </figure>
          )}

          <div className="hm-dialog-nav">
            <button
              type="button"
              className="hm-icon-btn"
              aria-label="Previous"
              onClick={() => step(-1)}
            >
              <Chevron direction="left" />
            </button>
            <span className="hm-dialog-count" aria-live="polite">
              {index !== null ? index + 1 : 0} / {items.length}
            </span>
            <button
              type="button"
              className="hm-icon-btn"
              aria-label="Next"
              onClick={() => step(1)}
            >
              <Chevron direction="right" />
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

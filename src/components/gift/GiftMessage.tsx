import type { Ref } from "react";
import { GIFT_MESSAGE } from "@/lib/constants";

export function GiftMessage({
  headingRef,
}: {
  headingRef: Ref<HTMLHeadingElement>;
}) {
  return (
    <section className="rounded-3xl bg-ivory-50 p-6 text-center shadow-xl sm:p-8">
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="font-display text-3xl font-bold uppercase leading-tight text-burgundy-800 focus:outline-none"
      >
        <span aria-hidden="true">🎁 </span>
        {GIFT_MESSAGE.heading}
      </h2>
      <div className="mt-4 space-y-3 text-base leading-relaxed text-ink-900">
        {GIFT_MESSAGE.paragraphs.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </div>
    </section>
  );
}

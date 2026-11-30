import "@/components/gift/gift.css";
import Link from "next/link";
import type { CSSProperties } from "react";
import { GiftBox } from "@/components/gift/GiftBox";
import { UiIcon } from "@/components/gift/art";
import { EVENT } from "@/lib/constants";
import { HERO } from "@/lib/content";

type SnowStyle = CSSProperties & Record<`--${string}`, string>;

const SNOW: SnowStyle[] = [
  { "--l": "5%", "--s": "4px", "--o": "0.7", "--t": "11s", "--d": "0s", "--dx": "20px" },
  { "--l": "13%", "--s": "3px", "--o": "0.5", "--t": "14s", "--d": "2s", "--dx": "-16px" },
  { "--l": "22%", "--s": "5px", "--o": "0.6", "--t": "12s", "--d": "5s", "--dx": "24px" },
  { "--l": "31%", "--s": "3px", "--o": "0.5", "--t": "15s", "--d": "1s", "--dx": "-20px" },
  { "--l": "40%", "--s": "4px", "--o": "0.7", "--t": "10s", "--d": "7s", "--dx": "18px" },
  { "--l": "50%", "--s": "3px", "--o": "0.45", "--t": "13s", "--d": "3s", "--dx": "-14px" },
  { "--l": "59%", "--s": "5px", "--o": "0.6", "--t": "12s", "--d": "8s", "--dx": "22px" },
  { "--l": "68%", "--s": "3px", "--o": "0.55", "--t": "16s", "--d": "4s", "--dx": "-18px" },
  { "--l": "77%", "--s": "4px", "--o": "0.7", "--t": "11s", "--d": "6s", "--dx": "16px" },
  { "--l": "86%", "--s": "3px", "--o": "0.5", "--t": "14s", "--d": "0.5s", "--dx": "-22px" },
  { "--l": "94%", "--s": "4px", "--o": "0.6", "--t": "13s", "--d": "9s", "--dx": "-12px" },
  { "--l": "46%", "--s": "2px", "--o": "0.5", "--t": "17s", "--d": "10s", "--dx": "12px" },
];

export function Hero() {
  return (
    <section className="hm-hero" aria-labelledby="hero-title">
      <div className="hm-hero-glow" aria-hidden="true" />
      <div className="hm-snow" aria-hidden="true">
        {SNOW.map((style, i) => (
          <span key={i} style={style} />
        ))}
      </div>

      <div className="hm-container hm-hero-grid">
        <div className="hm-hero-copy">
          <p className="hm-eyebrow hm-eyebrow--light">{HERO.eyebrow}</p>
          <h1 id="hero-title" className="hm-h1">
            {HERO.heading}
          </h1>
          <p className="hm-theme">{EVENT.theme}</p>
          <p className="hm-scripture">({EVENT.scripture})</p>
          <p className="hm-hero-support">{HERO.support}</p>

          <ul className="hm-facts">
            <li>
              <span className="hm-fact-icon">
                <UiIcon name="calendar" />
              </span>
              <span>{EVENT.dateDisplay}</span>
            </li>
            <li>
              <span className="hm-fact-icon">
                <UiIcon name="pin" />
              </span>
              <span>{EVENT.venueName}, Mowe, Ogun State</span>
            </li>
          </ul>

          {EVENT.freeFeeding && (
            <p className="hm-badges">
              <span className="hm-badge">Free feeding</span>
            </p>
          )}

          <div className="hm-cta-row">
            <Link href="/register" className="hm-btn hm-btn--gold hm-btn--lg">
              {HERO.primaryCta}
            </Link>
            <Link href="/details" className="hm-link-light">
              {HERO.secondaryCta}
            </Link>
          </div>
        </div>

        <div className="hm-hero-art">
          <GiftBox opening={false} />
          <p className="hm-gift-note">Your gift is waiting</p>
        </div>
      </div>
    </section>
  );
}

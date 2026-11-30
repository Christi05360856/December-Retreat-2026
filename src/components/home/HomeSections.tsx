import Image from "next/image";
import Link from "next/link";
import { Bow, BrandIcon, BRAND_COLORS, UiIcon } from "@/components/gift/art";
import { CONTACTS, EVENT, SOCIAL_LINKS } from "@/lib/constants";
import {
  ABOUT,
  DIRECTIONS_URL,
  FAQ_ITEMS,
  GIVING_THEMES,
  HQ_ADDRESS,
  PROGRAMME,
  SCRIPTURE_TEXT,
  SCRIPTURE_VERSION,
  THEME_COPY,
} from "@/lib/content";
import { FLYERS, PHOTOS } from "@/lib/gallery";
import { GalleryGrid } from "./GalleryGrid";

function ClockGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

function GiftGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <polyline points="20 12 20 22 4 22 4 12" />
      <rect x="2" y="7" width="20" height="5" />
      <line x1="12" y1="22" x2="12" y2="7" />
      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
    </svg>
  );
}

/* ---------- Theme card (scripture) ---------- */

function ThemeCard() {
  return (
    <aside className="hm-theme-card" aria-label="Theme and scripture">
      <p className="hm-eyebrow hm-eyebrow--light">{THEME_COPY.eyebrow}</p>
      <p className="hm-theme-title">{EVENT.theme}</p>
      <p className="hm-theme-ref">{EVENT.scripture}</p>
      <blockquote className="hm-verse">
        “{SCRIPTURE_TEXT}”
        <footer>
          {EVENT.scripture} ({SCRIPTURE_VERSION})
        </footer>
      </blockquote>
    </aside>
  );
}

/* ---------- Homepage: about + theme ---------- */

export function AboutSection() {
  return (
    <section id="about" className="hm-section">
      <div className="hm-container hm-split">
        <div>
          <p className="hm-eyebrow">{ABOUT.eyebrow}</p>
          <h2 className="hm-h2">{ABOUT.heading}</h2>
          {ABOUT.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 48)} className="hm-lead">
              {paragraph}
            </p>
          ))}
          <p className="hm-cta-row hm-cta-row--tight">
            <Link href="/register" className="hm-btn hm-btn--burgundy">
              Register now
            </Link>
          </p>
        </div>
        <ThemeCard />
      </div>
    </section>
  );
}

/* ---------- Homepage: programme overview ---------- */

export function ProgrammeSection() {
  return (
    <section className="hm-section hm-section--cream" id="programme">
      <div className="hm-container">
        <p className="hm-eyebrow">{PROGRAMME.eyebrow}</p>
        <h2 className="hm-h2">{PROGRAMME.heading}</h2>
        {PROGRAMME.paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 48)} className="hm-lead">
            {paragraph}
          </p>
        ))}

        <div className="hm-card hm-preview-card" style={{ marginTop: "1.5rem" }}>
          <ul className="hm-contact-list">
            <li>
              <span className="hm-contact-row">
                <span className="hm-card-icon hm-card-icon--sm">
                  <UiIcon name="calendar" />
                </span>
                <span>{EVENT.dateDisplay}</span>
              </span>
            </li>
            <li>
              <span className="hm-contact-row">
                <span className="hm-card-icon hm-card-icon--sm">
                  <ClockGlyph />
                </span>
                <span>
                  {EVENT.schedule
                    .map((slot) => `${slot.label} ${slot.time}`)
                    .join(" · ")}
                </span>
              </span>
            </li>
            <li>
              <span className="hm-contact-row">
                <span className="hm-card-icon hm-card-icon--sm">
                  <UiIcon name="pin" />
                </span>
                <span>
                  {EVENT.venueName}, Mowe, Ogun State
                </span>
              </span>
            </li>
            {EVENT.freeFeeding && (
              <li>
                <span className="hm-contact-row">
                  <span className="hm-card-icon hm-card-icon--sm">
                    <GiftGlyph />
                  </span>
                  <span>Free feeding throughout the retreat</span>
                </span>
              </li>
            )}
          </ul>
          <p className="hm-cta-row hm-cta-row--tight">
            <Link href="/details" className="hm-btn hm-btn--outline">
              All event details
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Homepage: six giving themes ---------- */

export function GivingThemesSection() {
  return (
    <section className="hm-section" id="messages" aria-labelledby="messages-title">
      <div className="hm-container">
        <p className="hm-eyebrow">From the message</p>
        <h2 id="messages-title" className="hm-h2">
          The heart of the retreat
        </h2>
        <p className="hm-lead">
          Six simple truths that shape this December gathering — drawn from the
          retreat message on giving, grace and God’s perfect gift.
        </p>
        <div className="hm-cards hm-cards--messages">
          {GIVING_THEMES.map((item) => (
            <article key={item.title} className="hm-card">
              <h3>{item.title}</h3>
              <p>{item.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Homepage: short event summary (kept for compatibility) ---------- */

export function DetailsPreview() {
  return <ProgrammeSection />;
}

/* ---------- Homepage: two photos and a "See more" button ---------- */

export function PhotoPreview() {
  return (
    <section className="hm-section" aria-labelledby="moments-title">
      <div className="hm-container">
        <p className="hm-eyebrow">Photo gallery</p>
        <h2 id="moments-title" className="hm-h2">
          Moments from past programmes
        </h2>
        <div className="hm-preview">
          <GalleryGrid
            items={PHOTOS.slice(0, 2)}
            variant="photos"
            label="Photo highlights"
          />
        </div>
        <p className="hm-cta-row hm-cta-row--tight">
          <Link href="/gallery" className="hm-btn hm-btn--burgundy">
            See more photos
          </Link>
        </p>
      </div>
    </section>
  );
}

/* ---------- Details page ---------- */

export function DetailsSection() {
  const directionsPhone = CONTACTS[2];
  return (
    <section className="hm-section hm-section--cream">
      <div className="hm-container">
        <p className="hm-eyebrow">Event information</p>
        <h2 className="hm-h2">Everything you need to know</h2>
        {PROGRAMME.paragraphs.map((paragraph) => (
          <p key={paragraph.slice(0, 40)} className="hm-lead">
            {paragraph}
          </p>
        ))}

        <div className="hm-cards" style={{ marginTop: "1.75rem" }}>
          <article className="hm-card">
            <span className="hm-card-icon">
              <UiIcon name="calendar" />
            </span>
            <h3>Date</h3>
            <p>{EVENT.dateDisplay}</p>
          </article>

          <article className="hm-card">
            <span className="hm-card-icon">
              <ClockGlyph />
            </span>
            <h3>Time</h3>
            <ul className="hm-plain-list">
              {EVENT.schedule.map((slot) => (
                <li key={slot.label}>
                  <strong>{slot.label}</strong> {slot.time}
                </li>
              ))}
            </ul>
          </article>

          <article className="hm-card">
            <span className="hm-card-icon">
              <UiIcon name="pin" />
            </span>
            <h3>Venue</h3>
            <p>
              <strong>{EVENT.venueName}</strong>
              <br />
              {EVENT.venueAddress}
            </p>
            <div className="hm-card-actions">
              <a
                href={`tel:${directionsPhone.tel}`}
                className="hm-btn hm-btn--outline hm-btn--sm"
              >
                Call for directions
              </a>
              <a
                href={DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hm-btn hm-btn--outline hm-btn--sm"
              >
                Open in Maps
              </a>
            </div>
          </article>

          {EVENT.freeFeeding && (
            <article className="hm-card">
              <span className="hm-card-icon">
                <GiftGlyph />
              </span>
              <h3>Free feeding</h3>
              <p>Free feeding is provided throughout the retreat.</p>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}

export function ThemeSection() {
  return (
    <section className="hm-section">
      <div className="hm-container hm-split">
        <div>
          <p className="hm-eyebrow">{THEME_COPY.eyebrow}</p>
          <h2 className="hm-h2">{THEME_COPY.heading}</h2>
          {THEME_COPY.paragraphs.map((paragraph) => (
            <p key={paragraph.slice(0, 48)} className="hm-lead">
              {paragraph}
            </p>
          ))}
        </div>
        <ThemeCard />
      </div>
    </section>
  );
}

/* ---------- FAQ ---------- */

export function FaqSection() {
  return (
    <section className="hm-section hm-section--cream" id="faq" aria-labelledby="faq-title">
      <div className="hm-container">
        <p className="hm-eyebrow">FAQ</p>
        <h2 id="faq-title" className="hm-h2">
          Frequently asked questions
        </h2>
        <p className="hm-lead">
          Quick answers about the retreat, registration and attendance.
        </p>
        <div className="hm-faq">
          {FAQ_ITEMS.map((item) => (
            <details key={item.question} className="hm-faq-item">
              <summary>{item.question}</summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
        <p className="hm-cta-row hm-cta-row--tight" style={{ marginTop: "1.5rem" }}>
          <Link href="/register" className="hm-btn hm-btn--burgundy">
            Register now
          </Link>
          <Link href="/contact" className="hm-btn hm-btn--outline">
            Contact us
          </Link>
        </p>
      </div>
    </section>
  );
}

/* ---------- Gallery page ---------- */

export function PhotosSection() {
  return (
    <section className="hm-section">
      <div className="hm-container">
        <p className="hm-eyebrow">Photo gallery</p>
        <h2 className="hm-h2">Moments from past programmes</h2>
        <GalleryGrid items={PHOTOS} variant="photos" label="Photo gallery" />
      </div>
    </section>
  );
}

export function FlyersSection() {
  return (
    <section className="hm-section hm-section--dark">
      <div className="hm-container">
        <p className="hm-eyebrow hm-eyebrow--light">Past programmes</p>
        <h2 className="hm-h2 hm-h2--light">Through the years</h2>
        <p className="hm-lead hm-lead--light">
          A look back at previous retreats and conventions. Tap a flyer to view
          it bigger.
        </p>
        <GalleryGrid
          items={FLYERS}
          variant="flyers"
          label="Past programme flyers"
        />
      </div>
    </section>
  );
}

/* ---------- Registration call to action ---------- */

export function RegisterBand() {
  return (
    <section className="hm-register" aria-labelledby="register-title">
      <div className="hm-container hm-register-inner">
        <Bow id="regbow" tone="gold" className="hm-register-bow" />
        <h2 id="register-title" className="hm-register-title">
          Your gift is waiting
        </h2>
        <p className="hm-register-text">
          Register yourself, and your children too, in just a few taps. Members
          and invitees are welcome.
        </p>
        <Link href="/register" className="hm-btn hm-btn--gold hm-btn--lg">
          Register for the Retreat
        </Link>
      </div>
    </section>
  );
}

/* ---------- Social media ---------- */

export function FollowSection() {
  return (
    <section className="hm-section">
      <div className="hm-container hm-center">
        <p className="hm-eyebrow">Stay connected</p>
        <h2 className="hm-h2">Follow our official pages</h2>
        <p className="hm-lead hm-lead--center">
          Updates, highlights and lots more.
        </p>
        <ul className="hm-social">
          {SOCIAL_LINKS.map((link) => (
            <li key={link.name}>
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Follow us on ${link.name}`}
              >
                <span
                  className="hm-social-icon"
                  style={{ backgroundColor: BRAND_COLORS[link.name] }}
                >
                  <BrandIcon name={link.name} />
                </span>
                <span className="hm-social-name">{link.name}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Contact page ---------- */

export function ContactSection() {
  return (
    <section className="hm-section hm-section--cream">
      <div className="hm-container">
        <p className="hm-eyebrow">Get in touch</p>
        <h2 className="hm-h2">Call or visit us</h2>

        <div className="hm-contact-grid">
          <div className="hm-card">
            <h3>Call us</h3>
            <ul className="hm-contact-list">
              {CONTACTS.map((contact) => (
                <li key={contact.tel}>
                  <a href={`tel:${contact.tel}`}>
                    <span className="hm-card-icon hm-card-icon--sm">
                      <UiIcon name="phone" />
                    </span>
                    <span>{contact.display}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="hm-card">
            <h3>Headquarters</h3>
            <ul className="hm-contact-list">
              <li>
                <span className="hm-contact-row">
                  <span className="hm-card-icon hm-card-icon--sm">
                    <UiIcon name="pin" />
                  </span>
                  <span>{HQ_ADDRESS}</span>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */

export function SiteFooter() {
  return (
    <footer className="hm-footer">
      <div className="hm-container hm-center">
        <Image
          src="/images/logo.jpeg"
          alt="Living Christ Disciples Assembly International logo"
          width={56}
          height={56}
          className="hm-footer-logo"
        />
        <p className="hm-footer-name">{EVENT.church}</p>
        <p className="hm-footer-theme">
          {EVENT.title} · {EVENT.theme} ({EVENT.scripture})
        </p>
        <p className="hm-footer-links">
          <Link href="/">Home</Link>
          <Link href="/details">Details</Link>
          <Link href="/faq">FAQ</Link>
          <Link href="/gallery">Gallery</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/register">Register</Link>
        </p>
        <p className="hm-footer-copy">© 2026 {EVENT.church}</p>
      </div>
    </footer>
  );
      }

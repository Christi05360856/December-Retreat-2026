import "./pages.css";
import Image from "next/image";
import Link from "next/link";

const LINKS = [
  { href: "/", label: "Home", key: "home" },
  { href: "/details", label: "Details", key: "details" },
  { href: "/gallery", label: "Gallery", key: "gallery" },
  { href: "/contact", label: "Contact", key: "contact" },
] as const;

export type NavKey = (typeof LINKS)[number]["key"];

function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
      focusable="false"
    >
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

export function SiteHeader({ current }: { current?: NavKey }) {
  return (
    <>
      <a href="#main" className="hm-skip">
        Skip to content
      </a>
      <header className="hm-header">
        <div className="hm-container hm-header-inner">
          <Link href="/" className="hm-brand" aria-label="LCDAI home">
            <Image
              src="/images/logo.jpeg"
              alt=""
              width={40}
              height={40}
              priority
              className="hm-brand-logo"
            />
            <span className="hm-brand-text">
              <strong>LCDAI</strong>
              <small>December Retreat 2026</small>
            </span>
          </Link>

          <nav aria-label="Main" className="hm-nav">
            {LINKS.map((link) => (
              <Link
                key={link.key}
                href={link.href}
                aria-current={current === link.key ? "page" : undefined}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <Link href="/register" className="hm-btn hm-btn--gold hm-btn--sm">
            Register
          </Link>

          <details className="hm-menu">
            <summary aria-label="Open menu">
              <MenuIcon />
            </summary>
            <nav aria-label="Menu" className="hm-menu-panel">
              {LINKS.map((link) => (
                <Link
                  key={link.key}
                  href={link.href}
                  aria-current={current === link.key ? "page" : undefined}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </header>
    </>
  );
}

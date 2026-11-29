import Image from "next/image";
import Link from "next/link";

export function SiteHeader() {
  return (
    <>
      <a href="#about" className="hm-skip">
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
            <a href="#about">About</a>
            <a href="#details">Details</a>
            <a href="#past">Past programmes</a>
            <a href="#gallery">Gallery</a>
            <a href="#contact">Contact</a>
          </nav>

          <Link href="/register" className="hm-btn hm-btn--gold hm-btn--sm">
            Register
          </Link>
        </div>
      </header>
    </>
  );
}

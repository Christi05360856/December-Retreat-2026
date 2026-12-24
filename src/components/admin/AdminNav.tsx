"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview", exact: true, ownerOnly: false },
  { href: "/admin/participants", label: "Participants", exact: false, ownerOnly: false },
  { href: "/admin/check-in", label: "Check-in", exact: false, ownerOnly: false },
  { href: "/admin/hostels", label: "Hostels", exact: false, ownerOnly: false },
  { href: "/admin/tags", label: "Tags", exact: false, ownerOnly: false },
  { href: "/admin/support", label: "Support", exact: false, ownerOnly: false },
  { href: "/admin/admins", label: "Admin Access", exact: false, ownerOnly: true },
  { href: "/admin/activity", label: "Activity", exact: false, ownerOnly: true },
];

export function AdminNav({ isOwner }: { isOwner: boolean }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="ad-nav">
      {LINKS.filter((l) => isOwner || !l.ownerOnly).map((link) => {
        const here = link.exact
          ? pathname === link.href
          : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={here ? "page" : undefined}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}

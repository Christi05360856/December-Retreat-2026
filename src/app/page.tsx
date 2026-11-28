import Image from "next/image";
import Link from "next/link";
import { EVENT } from "@/lib/constants";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-burgundy-900 via-burgundy-800 to-burgundy-700 px-5 py-12 text-ivory-50">
      <div className="mx-auto flex max-w-xl flex-col items-center text-center">
        <div className="rounded-full bg-white p-1.5 shadow-lg">
          <Image
            src="/images/logo.jpeg"
            alt="Living Christ Disciples Assembly International logo"
            width={110}
            height={110}
            priority
            className="rounded-full"
          />
        </div>

        <p className="mt-6 text-sm tracking-widest text-gold-300">
          {EVENT.church.toUpperCase()} PRESENTS
        </p>
        <h1 className="mt-3 font-display text-5xl font-bold uppercase leading-none sm:text-6xl">
          National December Retreat{" "}
          <span className="text-gold-400">2026</span>
        </h1>
        <p className="mt-5 font-display text-2xl uppercase text-gold-300">
          {EVENT.theme}
        </p>
        <p className="text-gold-400">({EVENT.scripture})</p>

        <p className="mt-6 text-lg">{EVENT.dateDisplay}</p>
        <p className="mt-1 text-ivory-200">
          {EVENT.venueName}, {EVENT.venueAddress}
        </p>

        <Link
          href="/register"
          className="mt-8 inline-flex min-h-12 items-center justify-center rounded-full bg-gold-400 px-8 py-3 font-semibold text-burgundy-900 shadow-lg transition hover:bg-gold-300"
        >
          Register for the Retreat
        </Link>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { RegistrationFlow } from "@/components/registration/RegistrationFlow";
import { EVENT } from "@/lib/constants";

export const metadata: Metadata = {
  title: `Register | ${EVENT.title}`,
};

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-burgundy-900 to-burgundy-700 px-4 py-8 sm:py-12">
      <div className="mx-auto w-full max-w-2xl">
        <header className="flex flex-col items-center text-center text-ivory-50">
          <div className="rounded-full bg-white p-1 shadow-lg">
            <Image
              src="/images/logo.jpeg"
              alt="Living Christ Disciples Assembly International logo"
              width={72}
              height={72}
              className="rounded-full"
            />
          </div>
          <h1 className="mt-4 font-display text-3xl font-bold uppercase leading-tight sm:text-4xl">
            Register for the Retreat
          </h1>
          <p className="mt-1 text-gold-300">
            {EVENT.title} · {EVENT.dateDisplay}
          </p>
        </header>

        <div className="mt-6 rounded-3xl bg-ivory-50 p-5 shadow-xl sm:p-8">
          <RegistrationFlow />
        </div>

        <p className="mt-6 text-center text-sm text-ivory-200">
          <Link href="/" className="underline">
            Back to homepage
          </Link>
        </p>
      </div>
    </main>
  );
}

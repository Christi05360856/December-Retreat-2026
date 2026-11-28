"use client";

export default function GiftError({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-gradient-to-b from-burgundy-950 via-burgundy-900 to-burgundy-700 px-4 py-10">
      <div className="mx-auto w-full max-w-xl rounded-3xl bg-ivory-50 p-6 shadow-xl">
        <h1 className="font-display text-3xl uppercase text-burgundy-800">
          Something went wrong
        </h1>
        <p className="mt-3 text-ink-900">
          Your registration is saved. We just could not display your card this
          time. Please try again, or contact the retreat administrator if it
          keeps happening.
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-full bg-gold-400 px-6 py-3 font-semibold text-burgundy-900"
        >
          Try again
        </button>
      </div>
    </main>
  );
}

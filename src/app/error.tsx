'use client';

import Link from 'next/link';

export default function GlobalErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-ocean-deep px-4 py-20 text-sand-light">
      <div className="max-w-lg w-full text-center rounded-3xl border border-rose-400/25 bg-ocean-card/90 p-8 sm:p-12 shadow-2xl">
        <span className="inline-block rounded-full bg-rose-500/20 px-4 py-1 text-xs font-bold uppercase tracking-[0.2em] text-rose-200 mb-4">
          Temporary Issue
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-white mb-3">
          Something Went Wrong
        </h1>
        <p className="text-sm sm:text-base text-sand-light/75 mb-8 leading-relaxed">
          We couldn&apos;t load this page cleanly right now. Please try again in a moment.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-3 text-sm font-bold text-white shadow-lg cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:border-coastal-gold hover:text-coastal-gold transition-colors"
          >
            Return Home
          </Link>
        </div>
      </div>
    </main>
  );
}

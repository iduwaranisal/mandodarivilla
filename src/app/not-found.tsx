import Link from 'next/link';

export default function NotFoundPage() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-ocean-deep px-4 py-20 text-sand-light">
      <div className="max-w-lg w-full text-center rounded-3xl border border-white/10 bg-ocean-card/85 p-8 sm:p-12 shadow-2xl">
        <span className="inline-block rounded-full bg-terracotta/20 px-4 py-1 text-xs font-bold uppercase tracking-[0.2em] text-coastal-gold mb-4">
          404 • Page Not Found
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-white mb-3">
          This Coastal Path Doesn&apos;t Exist
        </h1>
        <p className="text-sm sm:text-base text-sand-light/75 mb-8 leading-relaxed">
          The page you&apos;re looking for may have moved. Head back to Mandodari Twin Villa or check live villa availability.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-3 text-sm font-bold text-white shadow-lg"
          >
            Back to Home
          </Link>
          <Link
            href="/booking"
            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:border-coastal-gold hover:text-coastal-gold transition-colors"
          >
            Check Availability
          </Link>
        </div>
      </div>
    </main>
  );
}

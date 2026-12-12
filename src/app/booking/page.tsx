import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingClient from '@/components/BookingClient';
import { getBookingPageSSRData } from '@/lib/data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Reserve Your Stay | Mandodari Twin Villa, Tangalle',
  description:
    'Check real-time availability and reserve your private pool villa stay at Mandodari Twin Villa in Goyambokka, Tangalle with instant conflict-free date locking.',
};

export default async function BookingPage({
  searchParams,
}: {
  searchParams: Promise<{ room?: string }>;
}) {
  const [{ site, unitLocks, todayISO }, resolvedSearch] = await Promise.all([
    getBookingPageSSRData(),
    searchParams,
  ]);

  const { settings, content, packages, seasonalRates } = site;
  const initialRoomSlug =
    typeof resolvedSearch.room === 'string' ? resolvedSearch.room : undefined;

  return (
    <>
      <Header settings={settings} />

      <section className="border-b border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(217,119,87,0.22),transparent_55%),linear-gradient(180deg,#0b1520_0%,#101e2b_100%)] pt-28 pb-10 sm:pt-36 sm:pb-12">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
            {content.bookingPage.eyebrow}
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-semibold text-white mt-3 mb-3 leading-tight">
            {content.bookingPage.heading}
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-sand-light/75">
            {content.bookingPage.subtitle}
          </p>
        </div>
      </section>

      <main className="bg-ocean-deep py-8 sm:py-14 pb-32 lg:pb-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <BookingClient
            settings={settings}
            packages={packages}
            seasonalRates={seasonalRates}
            initialUnitLocks={unitLocks}
            todayISO={todayISO}
            initialRoomSlug={initialRoomSlug}
            policyNote={content.bookingPage.policyNote}
          />
        </div>
      </main>

      <Footer settings={settings} />
    </>
  );
}

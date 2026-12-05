import { Suspense } from 'react';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import BookingClient from '@/components/BookingClient';

export const metadata: Metadata = {
  title: 'Reserve Your Stay — Mandodari Twin Villa | Tangalle',
  description:
    'Plan your check-in and check-out dates at Mandodari Twin Villa in Goyambokka, Tangalle using our dual booking calendars and confirm directly via WhatsApp or Booking.com.',
};

export default function BookingPage() {
  return (
    <>
      <Header />

      <section className="border-b border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(217,119,87,0.22),transparent_55%),linear-gradient(180deg,#0b1520_0%,#101e2b_100%)] pt-28 pb-10 sm:pt-36 sm:pb-12">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <span className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.22em] text-coastal-gold before:h-0.5 before:w-8 sm:before:w-10 before:bg-terracotta">
            Instant Date &amp; Villa Planner
          </span>
          <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-semibold text-white mt-3 mb-3 leading-tight">
            Select Your Check-In &amp; Check-Out
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-sand-light/75">
            Pick your arrival and departure dates using our two dedicated calendars, choose your stay option, and confirm directly via WhatsApp or Booking.com — no lengthy forms required.
          </p>
        </div>
      </section>

      <main className="bg-ocean-deep py-10 sm:py-14 pb-20">
        <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
          <Suspense fallback={<div className="py-10 text-sm text-sand-light/70">Loading booking calendars...</div>}>
            <BookingClient />
          </Suspense>
        </div>
      </main>

      <Footer />
    </>
  );
}

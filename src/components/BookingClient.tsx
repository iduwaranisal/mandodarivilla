'use client';

import { CSSProperties, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { VILLA_INFO, VILLA_PACKAGES, VillaPackage } from '@/data/villaData';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function startOfDay(d: Date): Date {
  const copy = new Date(d);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function formatISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDisplay(d: Date): string {
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function diffNights(a: Date, b: Date): number {
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24)));
}

interface CalendarProps {
  type: 'checkin' | 'checkout';
  viewDate: Date;
  today: Date;
  checkInDate: Date;
  checkOutDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (date: Date) => void;
}

function ModernCalendar({
  type,
  viewDate,
  today,
  checkInDate,
  checkOutDate,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
}: CalendarProps) {
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const isCheckIn = type === 'checkin';
  const spacers = Array.from({ length: firstDay });
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div
      aria-label={isCheckIn ? 'Check-in Calendar' : 'Check-out Calendar'}
      className={
        isCheckIn
          ? 'cal-checkin rounded-3xl border border-terracotta/35 bg-gradient-to-b from-ocean-card/95 to-ocean-deep/95 p-4 sm:p-6 shadow-2xl'
          : 'cal-checkout rounded-3xl border border-espresso/15 bg-sand-light p-4 sm:p-6 text-espresso shadow-xl'
      }
    >
      <span
        className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] mb-3 ${
          isCheckIn ? 'bg-terracotta/20 text-coastal-gold' : 'bg-lagoon/12 text-lagoon'
        }`}
      >
        {isCheckIn ? '● Check-In Calendar' : '○ Check-Out Calendar'}
      </span>

      <div className="flex items-center justify-between mb-4">
        <h2 className="font-serif text-xl sm:text-2xl font-semibold">
          {MONTHS[month]} {year}
        </h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous Month"
            className={`grid h-8 w-8 place-items-center rounded-full text-lg transition-colors cursor-pointer ${
              isCheckIn
                ? 'bg-white/10 text-white hover:bg-terracotta'
                : 'bg-espresso/10 text-espresso hover:bg-espresso hover:text-white'
            }`}
          >
            &lsaquo;
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Next Month"
            className={`grid h-8 w-8 place-items-center rounded-full text-lg transition-colors cursor-pointer ${
              isCheckIn
                ? 'bg-white/10 text-white hover:bg-terracotta'
                : 'bg-espresso/10 text-espresso hover:bg-espresso hover:text-white'
            }`}
          >
            &rsaquo;
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center mb-1.5">
        {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
          <span key={d} className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-60 py-1">
            {d}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
        {spacers.map((_, idx) => (
          <span key={`sp-${idx}`} />
        ))}
        {days.map((day) => {
          const cellDate = startOfDay(new Date(year, month, day));
          const isPast = cellDate < today;
          const isInvalidCheckout = !isCheckIn && cellDate <= checkInDate;
          const disabled = isPast || isInvalidCheckout;

          const isSelected = isCheckIn
            ? cellDate.getTime() === checkInDate.getTime()
            : cellDate.getTime() === checkOutDate.getTime();

          const inRange = cellDate > checkInDate && cellDate < checkOutDate;

          let stateClass = isCheckIn
            ? 'rounded-xl text-sand-light hover:bg-terracotta/25'
            : 'rounded-full text-espresso hover:bg-lagoon/15';

          if (inRange) {
            stateClass = isCheckIn
              ? 'rounded-xl bg-coastal-gold/20 text-white'
              : 'rounded-full bg-lagoon/15 text-lagoon';
          }

          if (isSelected) {
            stateClass = isCheckIn
              ? 'selected rounded-xl bg-terracotta text-white shadow-lg shadow-terracotta/30'
              : 'selected rounded-full bg-lagoon text-white shadow-lg shadow-lagoon/30';
          }

          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(cellDate)}
              className={`aspect-square grid place-items-center text-xs sm:text-sm font-semibold transition-all ${
                disabled ? 'opacity-25 cursor-not-allowed pointer-events-none' : 'cursor-pointer'
              } ${stateClass}`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function BookingClient() {
  const searchParams = useSearchParams();
  const [today] = useState<Date>(() => startOfDay(new Date()));

  const [checkInDate, setCheckInDate] = useState<Date>(() => {
    const d = startOfDay(new Date());
    d.setDate(d.getDate() + 1);
    return d;
  });

  const [checkOutDate, setCheckOutDate] = useState<Date>(() => {
    const d = startOfDay(new Date());
    d.setDate(d.getDate() + 3);
    return d;
  });

  const [checkInView, setCheckInView] = useState<Date>(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [checkOutView, setCheckOutView] = useState<Date>(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedRoom, setSelectedRoom] = useState<VillaPackage>(VILLA_PACKAGES[0]);
  const [adults, setAdults] = useState(2);

  useEffect(() => {
    const roomParam = searchParams.get('room');
    if (roomParam) {
      const found = VILLA_PACKAGES.find((r) => r.id === roomParam);
      if (found) {
        setSelectedRoom(found);
        setAdults(Math.min(adults, found.maxGuests));
      }
    }
  }, [searchParams, adults]);

  const nights = diffNights(checkInDate, checkOutDate);
  const totalRate = selectedRoom.rate !== null ? selectedRoom.rate * nights : null;

  const handleSelectCheckIn = (date: Date) => {
    setCheckInDate(date);
    if (checkOutDate <= date) {
      const next = new Date(date);
      next.setDate(next.getDate() + 1);
      setCheckOutDate(next);
      setCheckOutView(new Date(next.getFullYear(), next.getMonth(), 1));
    }
  };

  const handleSelectCheckOut = (date: Date) => {
    if (date <= checkInDate) return;
    setCheckOutDate(date);
  };

  const bookingComUrl = `${VILLA_INFO.bookingUrl}?checkin=${formatISO(checkInDate)}&checkout=${formatISO(
    checkOutDate
  )}&group_adults=${adults}&no_rooms=1`;

  const waMessage = [
    `Hello Mandodari Twin Villa!`,
    `I would like to check availability for:`,
    `- Package: ${selectedRoom.name}`,
    `- Check-in: ${formatDisplay(checkInDate)} (from 2:00 PM)`,
    `- Check-out: ${formatDisplay(checkOutDate)} (by 11:00 AM)`,
    `- Nights: ${nights}`,
    `- Guests: ${adults} adult(s)`,
    totalRate !== null
      ? `- Estimated Total: LKR ${totalRate.toLocaleString()} (includes free breakfast)`
      : `- Rate: Custom 1–2 guest direct quote`,
  ].join('\n');

  const waUrl = `${VILLA_INFO.whatsappUrl}&text=${encodeURIComponent(waMessage)}`;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Dual Calendars + Package Selection */}
      <div className="lg:col-span-8 flex flex-col gap-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <ModernCalendar
            type="checkin"
            viewDate={checkInView}
            today={today}
            checkInDate={checkInDate}
            checkOutDate={checkOutDate}
            onPrevMonth={() => setCheckInView(new Date(checkInView.getFullYear(), checkInView.getMonth() - 1, 1))}
            onNextMonth={() => setCheckInView(new Date(checkInView.getFullYear(), checkInView.getMonth() + 1, 1))}
            onSelectDate={handleSelectCheckIn}
          />
          <ModernCalendar
            type="checkout"
            viewDate={checkOutView}
            today={today}
            checkInDate={checkInDate}
            checkOutDate={checkOutDate}
            onPrevMonth={() => setCheckOutView(new Date(checkOutView.getFullYear(), checkOutView.getMonth() - 1, 1))}
            onNextMonth={() => setCheckOutView(new Date(checkOutView.getFullYear(), checkOutView.getMonth() + 1, 1))}
            onSelectDate={handleSelectCheckOut}
          />
        </div>

        {/* Stay Option Selector */}
        <div className="rounded-3xl border border-white/10 bg-ocean-card/70 p-6 sm:p-7">
          <h3 className="font-serif text-2xl font-semibold text-white mb-4">Choose Your Stay Option</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {VILLA_PACKAGES.map((pkg, idx) => {
              const active = selectedRoom.id === pkg.id;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => {
                    setSelectedRoom(pkg);
                    setAdults((a) => Math.min(a, pkg.maxGuests));
                  }}
                  style={{ '--reveal-delay': `${idx * 60}ms` } as CSSProperties}
                  className={`text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${
                    active
                      ? 'border-terracotta bg-terracotta/15 shadow-lg shadow-terracotta/10'
                      : 'border-white/10 bg-white/[0.03] hover:border-coastal-gold/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="font-serif text-lg font-semibold text-white">{pkg.name}</span>
                    <span className="text-xs font-bold text-coastal-gold">{pkg.rateLabel}</span>
                  </div>
                  <p className="text-xs text-sand-light/70">{pkg.shortDesc}</p>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div>
              <span className="text-sm font-semibold text-white block">Number of Guests</span>
              <span className="text-xs text-sand-light/65">Max {selectedRoom.maxGuests} adults for {selectedRoom.name}</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAdults((a) => Math.max(1, a - 1))}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/5 text-white hover:border-terracotta cursor-pointer"
              >
                &minus;
              </button>
              <span className="w-8 text-center text-base font-bold text-white">{adults}</span>
              <button
                type="button"
                onClick={() => setAdults((a) => Math.min(selectedRoom.maxGuests, a + 1))}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/20 bg-white/5 text-white hover:border-terracotta cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Right Column: Live Summary Card */}
      <aside className="lg:col-span-4 rounded-3xl border border-terracotta/35 bg-gradient-to-b from-ocean-card to-ocean-slate p-6 sm:p-7 shadow-2xl lg:sticky lg:top-24">
        <span className="inline-block rounded-full bg-terracotta/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-coastal-gold mb-3">
          Reservation Summary
        </span>
        <h3 className="font-serif text-2xl font-semibold text-white mb-4">{selectedRoom.name}</h3>

        <div className="flex flex-col gap-3 border-y border-white/10 py-4 text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-sand-light/70">Check-in</span>
            <span className="font-semibold text-white">{formatDisplay(checkInDate)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-sand-light/70">Check-out</span>
            <span className="font-semibold text-white">{formatDisplay(checkOutDate)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-sand-light/70">Stay Length</span>
            <span className="font-semibold text-white">{nights} {nights === 1 ? 'Night' : 'Nights'}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-sand-light/70">Guests</span>
            <span className="font-semibold text-white">{adults} {adults === 1 ? 'Adult' : 'Adults'}</span>
          </div>
        </div>

        <div className="py-5">
          <span className="block text-xs uppercase tracking-wider text-sand-light/65 mb-1">
            Estimated Direct Total
          </span>
          <div className="font-serif text-3xl font-bold text-coastal-gold">
            {totalRate !== null ? `LKR ${totalRate.toLocaleString()}` : 'Custom Direct Quote'}
          </div>
          <p className="text-xs text-sand-light/65 mt-1">
            Includes free breakfast, private pool &amp; parking.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-shimmer inline-flex items-center justify-center rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-terracotta/25 transition-all hover:-translate-y-0.5"
          >
            Confirm via WhatsApp &rarr;
          </a>
          <a
            href={bookingComUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-all hover:border-coastal-gold hover:text-coastal-gold"
          >
            Check on Booking.com
          </a>
          <a
            href={`tel:${VILLA_INFO.phone.replace(/\s+/g, '')}`}
            className="text-center text-xs text-sand-light/70 hover:text-coastal-gold pt-1"
          >
            Or call {VILLA_INFO.displayPhone} directly
          </a>
        </div>
      </aside>
    </div>
  );
}

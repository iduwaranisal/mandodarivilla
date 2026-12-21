'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  CalendarCheck2,
  CheckCircle2,
  Lock,
  MessageCircle,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { submitPublicBookingAction } from '@/actions/booking';
import {
  findNextAvailableRangeForMode,
  formatUnitsBadge,
  getMaxCheckoutForCheckIn,
  getNightAvailability,
  isRangeAvailableForMode,
  toUnitLockSets,
  type UnitLockSets,
} from '@/lib/availability';
import {
  addDaysISO,
  calculateStayPricing,
  formatDisplayDate,
  formatShortDate,
} from '@/lib/dates';
import type {
  BookingDoc,
  InventoryMode,
  SeasonalRateDoc,
  SiteSettings,
  UnitLocksMap,
  VillaPackageDoc,
} from '@/types/villa';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function makeISODate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getMonthMeta(year: number, monthIndex: number) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  return { firstDay, daysInMonth };
}

interface RangeCalendarProps {
  viewYear: number;
  viewMonth: number;
  todayISO: string;
  checkInISO: string;
  checkOutISO: string | null;
  selectionStep: 'checkin' | 'checkout';
  inventoryMode: InventoryMode;
  unitLockSets: UnitLockSets;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate: (iso: string) => void;
  onSetStep: (step: 'checkin' | 'checkout') => void;
  onResetDates: () => void;
}

function SingleRangeCalendar({
  viewYear,
  viewMonth,
  todayISO,
  checkInISO,
  checkOutISO,
  selectionStep,
  inventoryMode,
  unitLockSets,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onSetStep,
  onResetDates,
}: RangeCalendarProps) {
  const [hoverISO, setHoverISO] = useState<string | null>(null);
  const { firstDay, daysInMonth } = getMonthMeta(viewYear, viewMonth);
  const spacers = Array.from({ length: firstDay });
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  const maxCheckoutBoundary = useMemo(
    () => getMaxCheckoutForCheckIn(checkInISO, unitLockSets, inventoryMode),
    [checkInISO, unitLockSets, inventoryMode]
  );

  const previewEndISO = useMemo(() => {
    if (checkOutISO) return checkOutISO;
    if (selectionStep === 'checkout' && hoverISO && hoverISO > checkInISO) {
      if (maxCheckoutBoundary && hoverISO > maxCheckoutBoundary) {
        return maxCheckoutBoundary;
      }
      return hoverISO;
    }
    return null;
  }, [checkOutISO, selectionStep, hoverISO, checkInISO, maxCheckoutBoundary]);

  const isSelectingCheckout = selectionStep === 'checkout' || !checkOutISO;

  return (
    <div
      id="booking-calendar-card"
      aria-label="Check-in and Check-out Calendar"
      className="rounded-3xl border border-terracotta/35 bg-gradient-to-b from-ocean-card/95 to-ocean-deep/95 p-4 sm:p-7 shadow-2xl"
    >
      {/* Interactive Check-in / Check-out Step Pills */}
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5 mb-5">
        <button
          type="button"
          onClick={() => onSetStep('checkin')}
          className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer ${
            !isSelectingCheckout
              ? 'border-terracotta bg-terracotta/15 shadow-md shadow-terracotta/15'
              : 'border-white/15 bg-white/[0.04] hover:border-terracotta/50'
          }`}
        >
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-coastal-gold">
              ● Check-in
            </span>
            <span className="text-sm sm:text-base font-semibold text-white">
              {formatDisplayDate(checkInISO)}
            </span>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-sand-light/60">
            2:00 PM
          </span>
        </button>

        <div className="hidden sm:grid h-8 w-8 place-items-center rounded-full border border-white/10 bg-white/5 text-coastal-gold">
          <ArrowRight size={15} />
        </div>

        <button
          type="button"
          onClick={() => onSetStep('checkout')}
          className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-left transition-all cursor-pointer ${
            isSelectingCheckout
              ? 'border-lagoon bg-lagoon/20 shadow-md shadow-lagoon/20 ring-1 ring-lagoon/50'
              : 'border-white/15 bg-white/[0.04] hover:border-lagoon/50'
          }`}
        >
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
              ○ Check-out
            </span>
            <span className="text-sm sm:text-base font-semibold text-white">
              {checkOutISO ? formatDisplayDate(checkOutISO) : 'Select departure date'}
            </span>
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-sand-light/60">
            11:00 AM
          </span>
        </button>
      </div>

      {/* Step Instruction + Month Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
            {MONTHS[viewMonth]} {viewYear}
          </h2>
          <p className="text-xs text-coastal-gold mt-0.5">
            {isSelectingCheckout
              ? 'Now tap your check-out date on the calendar below'
              : inventoryMode === 'single_wing'
              ? 'Showing live room availability — 2 separate rooms can be booked per night'
              : 'Showing full-villa availability — requires both rooms free'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onResetDates}
            title="Jump to today and reset dates"
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-sand-light/80 hover:border-coastal-gold hover:text-coastal-gold transition-colors cursor-pointer"
          >
            <RotateCcw size={12} />
            Today
          </button>
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous Month"
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg text-white hover:bg-terracotta transition-colors cursor-pointer"
          >
            &lsaquo;
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            aria-label="Next Month"
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-lg text-white hover:bg-terracotta transition-colors cursor-pointer"
          >
            &rsaquo;
          </button>
        </div>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center mb-1.5 sm:mb-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <span key={d} className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-sand-light/55 py-1">
            {d}
          </span>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div
        className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center"
        onMouseLeave={() => setHoverISO(null)}
      >
        {spacers.map((_, idx) => (
          <span key={`sp-${idx}`} />
        ))}
        {days.map((day) => {
          const cellISO = makeISODate(viewYear, viewMonth, day);
          const isToday = cellISO === todayISO;
          const isPast = cellISO < todayISO;
          const nightState = getNightAvailability(cellISO, unitLockSets, inventoryMode);
          const isBookedNight = nightState === 'booked';
          const isOneRoomLeft = nightState === 'partial';

          // The first blocked night after checkIn is selectable as morning check-out (by 11:00 AM)
          const isValidCheckoutBoundary =
            isSelectingCheckout &&
            maxCheckoutBoundary === cellISO &&
            cellISO > checkInISO &&
            isBookedNight;

          const disabled = isPast || (isBookedNight && !isValidCheckoutBoundary);

          const isCheckInDay = cellISO === checkInISO;
          const isCheckOutDay = checkOutISO !== null && cellISO === checkOutISO;
          const inRange =
            previewEndISO !== null && cellISO > checkInISO && cellISO < previewEndISO;
          const isHoverEnd =
            !checkOutISO && previewEndISO !== null && cellISO === previewEndISO;

          let stateClass =
            'rounded-xl text-sand-light bg-white/[0.03] border border-transparent hover:border-terracotta/60 hover:bg-terracotta/20';

          if (isOneRoomLeft && !isCheckInDay && !isCheckOutDay && !inRange) {
            stateClass =
              'rounded-xl text-amber-100 bg-amber-500/12 border border-amber-400/35 hover:border-terracotta hover:bg-terracotta/25';
          }

          if (inRange) {
            stateClass =
              'rounded-xl bg-coastal-gold/22 text-white border border-coastal-gold/30';
          }

          if (isHoverEnd && !isCheckInDay) {
            stateClass =
              'rounded-xl bg-lagoon/65 text-white border border-lagoon';
          }

          if (isCheckInDay) {
            stateClass =
              'rounded-xl bg-terracotta text-white border border-terracotta shadow-lg shadow-terracotta/35';
          }

          if (isCheckOutDay) {
            stateClass =
              'rounded-xl bg-lagoon text-white border border-lagoon shadow-lg shadow-lagoon/35';
          }

          if (isValidCheckoutBoundary && !isCheckOutDay) {
            stateClass =
              'rounded-xl bg-lagoon/15 text-emerald-200 border border-dashed border-lagoon/70 hover:bg-lagoon hover:text-white';
          } else if (isBookedNight && !isCheckOutDay && !isCheckInDay) {
            stateClass =
              'rounded-xl bg-rose-500/15 text-rose-300/65 line-through border border-rose-400/20';
          }

          return (
            <button
              key={day}
              type="button"
              disabled={disabled}
              onMouseEnter={() => {
                if (isSelectingCheckout && !disabled) setHoverISO(cellISO);
              }}
              title={
                isValidCheckoutBoundary
                  ? 'Available for morning check-out (by 11:00 AM)'
                  : isBookedNight
                  ? inventoryMode === 'entire_villa'
                    ? 'Both suites unavailable (1 or both booked — try Twin Suite Wing if 1 suite is free)'
                    : 'Both rooms booked — unavailable'
                  : isOneRoomLeft
                  ? '1 room remaining — bookable!'
                  : isPast
                  ? 'Past date'
                  : formatDisplayDate(cellISO)
              }
              onClick={() => onSelectDate(cellISO)}
              className={`relative h-11 sm:h-12 flex flex-col items-center justify-center text-xs sm:text-sm font-semibold transition-all ${
                isPast
                  ? 'opacity-25 cursor-not-allowed pointer-events-none'
                  : disabled
                  ? 'cursor-not-allowed'
                  : 'cursor-pointer'
              } ${isToday && !isCheckInDay && !isCheckOutDay ? 'ring-2 ring-coastal-gold/85 ring-offset-1 ring-offset-ocean-deep' : ''} ${stateClass}`}
            >
              <span>{day}</span>
              {isToday && !isCheckInDay && !isCheckOutDay && !isValidCheckoutBoundary && (
                <span className="text-[7.5px] font-bold uppercase tracking-wider leading-none text-coastal-gold">
                  TODAY
                </span>
              )}
              {isCheckInDay && (
                <span className="text-[8px] font-bold uppercase tracking-wider leading-none opacity-90">
                  IN
                </span>
              )}
              {isCheckOutDay && (
                <span className="text-[8px] font-bold uppercase tracking-wider leading-none opacity-90">
                  OUT
                </span>
              )}
              {isValidCheckoutBoundary && !isCheckOutDay && (
                <span className="text-[8px] font-bold uppercase tracking-tight leading-none text-emerald-300">
                  OUT
                </span>
              )}
              {isOneRoomLeft && !isToday && !isCheckInDay && !isCheckOutDay && !isValidCheckoutBoundary && (
                <span className="text-[8px] font-bold leading-none text-amber-300">
                  1 left
                </span>
              )}
              {isBookedNight && !isValidCheckoutBoundary && !isCheckOutDay && (
                <span className="absolute bottom-1 h-1 w-1 rounded-full bg-rose-400" />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/10 pt-3.5 text-[11px] text-sand-light/70">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-terracotta" />
          Check-in
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-lagoon" />
          Check-out
        </span>
        {inventoryMode === 'single_wing' && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/75" />
            1 Room Left (Bookable)
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
          Unavailable
        </span>
      </div>
    </div>
  );
}

interface BookingClientProps {
  settings: SiteSettings;
  packages: VillaPackageDoc[];
  seasonalRates: SeasonalRateDoc[];
  initialUnitLocks: UnitLocksMap;
  todayISO: string;
  initialRoomSlug?: string;
  policyNote: string;
}

export default function BookingClient({
  settings,
  packages,
  seasonalRates,
  initialUnitLocks,
  todayISO,
  initialRoomSlug,
  policyNote,
}: BookingClientProps) {
  const router = useRouter();
  const [unitLocks, setUnitLocks] = useState<UnitLocksMap>(initialUnitLocks);
  const unitLockSets = useMemo(() => toUnitLockSets(unitLocks), [unitLocks]);

  const defaultPkg =
    packages.find((p) => p.slug === initialRoomSlug) ?? packages[0];
  const [selectedPkg, setSelectedPkg] = useState<VillaPackageDoc>(defaultPkg);
  const [adults, setAdults] = useState(Math.min(2, defaultPkg?.maxGuests ?? 2));
  const [children, setChildren] = useState(0);

  const initialRange = useMemo(
    () =>
      findNextAvailableRangeForMode(
        todayISO,
        toUnitLockSets(initialUnitLocks),
        defaultPkg?.inventoryMode ?? 'entire_villa',
        2
      ),
    [todayISO, initialUnitLocks, defaultPkg]
  );

  const [checkInISO, setCheckInISO] = useState<string>(initialRange.checkIn);
  const [checkOutISO, setCheckOutISO] = useState<string | null>(initialRange.checkOut);
  const [selectionStep, setSelectionStep] = useState<'checkin' | 'checkout'>('checkin');

  const [todayY, todayM] = todayISO.split('-').map(Number);
  const [calendarView, setCalendarView] = useState({
    year: todayY,
    month: todayM - 1,
  });

  // Guest Reservation Form State
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestCountry, setGuestCountry] = useState('');
  const [arrivalTime, setArrivalTime] = useState('2:00 PM - 4:00 PM');
  const [specialRequests, setSpecialRequests] = useState('');

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingDoc | null>(null);
  const [footerInView, setFooterInView] = useState(false);

  useEffect(() => {
    const footerEl = document.getElementById('site-footer');
    if (!footerEl) return;
    const obs = new IntersectionObserver(
      (entries) => setFooterInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 }
    );
    obs.observe(footerEl);
    return () => obs.disconnect();
  }, []);

  const activeInventoryMode: InventoryMode = selectedPkg?.inventoryMode ?? 'entire_villa';

  const hasLocalConflict = useMemo(() => {
    if (!checkOutISO) return false;
    return !isRangeAvailableForMode(checkInISO, checkOutISO, unitLockSets, activeInventoryMode);
  }, [checkInISO, checkOutISO, unitLockSets, activeInventoryMode]);

  const pricing = useMemo(
    () =>
      selectedPkg && checkOutISO
        ? calculateStayPricing(
            checkInISO,
            checkOutISO,
            selectedPkg.rate,
            selectedPkg.slug,
            seasonalRates,
            0
          )
        : { nights: 0, breakdown: [], subtotal: null, totalAmount: null, effectiveNightlyRate: null },
    [checkInISO, checkOutISO, selectedPkg, seasonalRates]
  );

  const stepMonth = (current: { year: number; month: number }, delta: number) => {
    const dt = new Date(Date.UTC(current.year, current.month + delta, 1));
    return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() };
  };

  const handleSelectPackage = (pkg: VillaPackageDoc) => {
    setSelectedPkg(pkg);
    setAdults((a) => Math.min(a, pkg.maxGuests));
    setErrorMsg(null);

    // If current range conflicts under the newly chosen room/villa mode, jump to next clean dates for this option
    if (
      !checkOutISO ||
      !isRangeAvailableForMode(checkInISO, checkOutISO, unitLockSets, pkg.inventoryMode)
    ) {
      const nextClean = findNextAvailableRangeForMode(todayISO, unitLockSets, pkg.inventoryMode, 2);
      setCheckInISO(nextClean.checkIn);
      setCheckOutISO(nextClean.checkOut);
      setSelectionStep('checkin');
    }
  };

  const handleSelectDate = (iso: string) => {
    setErrorMsg(null);
    const nightState = getNightAvailability(iso, unitLockSets, activeInventoryMode);

    // Step 1: Picking a new Check-in date
    if (selectionStep === 'checkin' && checkOutISO !== null) {
      if (nightState === 'booked') return;
      setCheckInISO(iso);
      setCheckOutISO(null);
      setSelectionStep('checkout');
      return;
    }

    // Step 2: Picking Check-out date
    if (iso <= checkInISO) {
      if (nightState === 'booked') return;
      setCheckInISO(iso);
      setCheckOutISO(null);
      setSelectionStep('checkout');
      return;
    }

    if (!isRangeAvailableForMode(checkInISO, iso, unitLockSets, activeInventoryMode)) {
      if (nightState !== 'booked') {
        setCheckInISO(iso);
        setCheckOutISO(null);
        setSelectionStep('checkout');
      }
      return;
    }

    setCheckOutISO(iso);
    setSelectionStep('checkin');
  };

  const handleResetDates = () => {
    const clean = findNextAvailableRangeForMode(todayISO, unitLockSets, activeInventoryMode, 2);
    setCheckInISO(clean.checkIn);
    setCheckOutISO(clean.checkOut);
    setSelectionStep('checkin');
    setCalendarView({ year: todayY, month: todayM - 1 });
    setErrorMsg(null);
  };

  const handleSubmitReservation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPkg) return;
    setErrorMsg(null);

    if (!checkOutISO) {
      setErrorMsg('Please select a check-out date on the calendar first.');
      return;
    }

    if (hasLocalConflict) {
      setErrorMsg('Your selected date range is unavailable for this stay option. Please pick open dates.');
      return;
    }

    startTransition(async () => {
      const res = await submitPublicBookingAction({
        packageSlug: selectedPkg.slug,
        checkIn: checkInISO,
        checkOut: checkOutISO,
        adults,
        children,
        guestName,
        guestPhone,
        guestEmail,
        guestCountry,
        arrivalTime,
        specialRequests,
      });

      if (!res.ok) {
        setErrorMsg(res.error);
        router.refresh();
        return;
      }

      // Immediately update local wing locks state for the assigned room(s)
      setUnitLocks((prev) => {
        const nextA = new Set(prev.wing_a);
        const nextB = new Set(prev.wing_b);
        for (const u of res.data.assignedUnits) {
          for (const d of res.data.lockedDates) {
            if (u === 'wing_a') nextA.add(d);
            if (u === 'wing_b') nextB.add(d);
          }
        }
        return {
          wing_a: Array.from(nextA).sort(),
          wing_b: Array.from(nextB).sort(),
        };
      });
      setConfirmedBooking(res.data);
      router.refresh();
    });
  };

  if (!selectedPkg) {
    return (
      <div className="rounded-3xl border border-white/10 bg-ocean-card p-8 text-center text-sand-light">
        No stay packages are currently available. Please contact us directly at {settings.displayPhone}.
      </div>
    );
  }

  // Confirmed Booking Success View
  if (confirmedBooking) {
    const unitLabel = formatUnitsBadge(confirmedBooking.assignedUnits);
    const waConfirmMsg = [
      `Hello ${settings.name}!`,
      `I have just submitted a reservation on your website:`,
      `Booking Ref: ${confirmedBooking.reference}`,
      `Guest: ${confirmedBooking.guestName}`,
      `Package: ${confirmedBooking.packageName} (${unitLabel})`,
      `Check-in: ${formatDisplayDate(confirmedBooking.checkIn)} (${settings.checkInWindow})`,
      `Check-out: ${formatDisplayDate(confirmedBooking.checkOut)} (${settings.checkOutWindow})`,
      `Stay: ${confirmedBooking.nights} night(s) • ${confirmedBooking.adults} adult(s)${
        confirmedBooking.children > 0 ? `, ${confirmedBooking.children} child(ren)` : ''
      }`,
      confirmedBooking.totalAmount !== null
        ? `Total: ${confirmedBooking.currency} ${confirmedBooking.totalAmount.toLocaleString()}`
        : `Total: Direct Quote`,
    ].join('\n');

    const waConfirmUrl = `${settings.whatsappUrl}&text=${encodeURIComponent(waConfirmMsg)}`;

    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-emerald-400/35 bg-gradient-to-b from-ocean-card to-ocean-slate p-6 sm:p-10 shadow-2xl">
        <div className="flex items-center gap-3 mb-5">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
            <CheckCircle2 size={26} />
          </div>
          <div>
            <span className="inline-block rounded-full bg-emerald-500/20 px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">
              {confirmedBooking.status === 'confirmed'
                ? 'Booking Confirmed • Dates Locked'
                : 'Dates Locked • Reservation Received'}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white mt-1">
              Thank You, {confirmedBooking.guestName}!
            </h2>
          </div>
        </div>

        <p className="text-sm text-sand-light/80 leading-relaxed mb-6">
          Your <strong className="text-white">{unitLabel}</strong> is now locked in our live system so no other guest can double-book your dates.
        </p>

        <div className="rounded-2xl border border-terracotta/35 bg-ocean-deep/70 p-5 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 mb-3">
            <span className="text-xs uppercase tracking-widest text-sand-light/65">
              Reservation Reference
            </span>
            <span className="font-mono text-lg font-bold tracking-wider text-coastal-gold">
              {confirmedBooking.reference}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <span className="block text-xs text-sand-light/60">Villa Option</span>
              <span className="font-semibold text-white">{confirmedBooking.packageName}</span>
              <span className="block text-xs text-coastal-gold mt-0.5">{unitLabel}</span>
            </div>
            <div>
              <span className="block text-xs text-sand-light/60">Guests</span>
              <span className="font-semibold text-white">
                {confirmedBooking.adults} Adult{confirmedBooking.adults > 1 ? 's' : ''}
                {confirmedBooking.children > 0 ? `, ${confirmedBooking.children} Child(ren)` : ''}
              </span>
            </div>
            <div>
              <span className="block text-xs text-sand-light/60">Check-in</span>
              <span className="font-semibold text-white">{formatDisplayDate(confirmedBooking.checkIn)}</span>
            </div>
            <div>
              <span className="block text-xs text-sand-light/60">Check-out</span>
              <span className="font-semibold text-white">{formatDisplayDate(confirmedBooking.checkOut)}</span>
            </div>
            <div>
              <span className="block text-xs text-sand-light/60">Stay Length</span>
              <span className="font-semibold text-white">
                {confirmedBooking.nights} {confirmedBooking.nights === 1 ? 'Night' : 'Nights'}
              </span>
            </div>
            <div>
              <span className="block text-xs text-sand-light/60">Estimated Total</span>
              <span className="font-serif text-lg font-bold text-coastal-gold">
                {confirmedBooking.totalAmount !== null
                  ? `${confirmedBooking.currency} ${confirmedBooking.totalAmount.toLocaleString()}`
                  : 'Direct Quote'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <a
            href={waConfirmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-shimmer flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-terracotta/25 transition-all hover:-translate-y-0.5"
          >
            <MessageCircle size={17} />
            Send Ref via WhatsApp
          </a>
          <button
            type="button"
            onClick={() => {
              const nextClean = findNextAvailableRangeForMode(
                todayISO,
                unitLockSets,
                activeInventoryMode,
                2
              );
              setCheckInISO(nextClean.checkIn);
              setCheckOutISO(nextClean.checkOut);
              setSelectionStep('checkin');
              setCalendarView({ year: todayY, month: todayM - 1 });
              setSpecialRequests('');
              setConfirmedBooking(null);
            }}
            className="inline-flex items-center justify-center rounded-full border border-white/25 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition-all hover:border-coastal-gold hover:text-coastal-gold cursor-pointer"
          >
            Book Another Stay
          </button>
        </div>
      </div>
    );
  }

  const effectiveOutForLinks = checkOutISO || addDaysISO(checkInISO, 1);
  const bookingComUrl = `${settings.bookingUrl}?checkin=${checkInISO}&checkout=${effectiveOutForLinks}&group_adults=${adults}&no_rooms=1`;
  const waInquiryMsg = [
    `Hello ${settings.name}!`,
    `I would like to inquire about:`,
    `Package: ${selectedPkg.name}`,
    `Check in: ${formatDisplayDate(checkInISO)}`,
    `Check out: ${checkOutISO ? formatDisplayDate(checkOutISO) : 'To be selected'}`,
    `Nights: ${pricing.nights}`,
    `Guests: ${adults} adult(s)${children > 0 ? `, ${children} child(ren)` : ''}`,
    pricing.totalAmount !== null
      ? `Estimated Total: ${settings.currency} ${pricing.totalAmount.toLocaleString()}`
      : `Rate: Direct Quote`,
  ].join('\n');
  const waInquiryUrl = `${settings.whatsappUrl}&text=${encodeURIComponent(waInquiryMsg)}`;
  const hasSeasonalOverride = pricing.breakdown.some((b) => Boolean(b.label));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Stay Option -> Single Calendar -> Guest Details Form */}
      <div className="lg:col-span-8 flex flex-col gap-7">
        {/* Live Zero-Conflict Availability Badge */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-xs sm:text-sm text-emerald-100">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={18} className="text-emerald-300 shrink-0" />
            <span>
              <strong className="text-white">Live Room &amp; Villa Availability:</strong> Book the Entire Twin Villa (2 rooms) or an individual Private Twin Wing — synced in real time with zero overbooking.
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-bold text-emerald-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            Synced Live
          </span>
        </div>

        {/* Step 1: Stay Option Selector (drives calendar availability!) */}
        <div className="rounded-3xl border border-white/10 bg-ocean-card/70 p-6 sm:p-7">
          <h3 className="font-serif text-2xl font-semibold text-white mb-4">
            1. Choose Your Stay Option
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {packages.map((pkg) => {
              const active = selectedPkg.slug === pkg.slug;
              return (
                <button
                  key={pkg.id}
                  type="button"
                  onClick={() => handleSelectPackage(pkg)}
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
                  <p className="text-xs text-sand-light/70 mb-2">{pkg.shortDesc}</p>
                  <span className="inline-block rounded-full bg-white/8 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-coastal-gold/90">
                    {pkg.inventoryMode === 'single_wing'
                      ? '1 Suite (2 Suites Available Independently)'
                      : 'Both Suites (Wing A + Wing B)'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <div>
                <span className="text-sm font-semibold text-white block">Adults</span>
                <span className="text-xs text-sand-light/65">Max {selectedPkg.maxGuests} for {selectedPkg.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setAdults((a) => Math.max(1, a - 1))}
                  className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-white/5 text-white hover:border-terracotta cursor-pointer"
                >
                  &minus;
                </button>
                <span className="w-6 text-center text-base font-bold text-white">{adults}</span>
                <button
                  type="button"
                  onClick={() => setAdults((a) => Math.min(selectedPkg.maxGuests, a + 1))}
                  className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-white/5 text-white hover:border-terracotta cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
              <div>
                <span className="text-sm font-semibold text-white block">Children</span>
                <span className="text-xs text-sand-light/65">Children of all ages welcome</span>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setChildren((c) => Math.max(0, c - 1))}
                  className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-white/5 text-white hover:border-terracotta cursor-pointer"
                >
                  &minus;
                </button>
                <span className="w-6 text-center text-base font-bold text-white">{children}</span>
                <button
                  type="button"
                  onClick={() => setChildren((c) => Math.min(6, c + 1))}
                  className="grid h-8 w-8 place-items-center rounded-full border border-white/20 bg-white/5 text-white hover:border-terracotta cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Step 2: Single Range Calendar (Room-Aware) */}
        <SingleRangeCalendar
          viewYear={calendarView.year}
          viewMonth={calendarView.month}
          todayISO={todayISO}
          checkInISO={checkInISO}
          checkOutISO={checkOutISO}
          selectionStep={selectionStep}
          inventoryMode={activeInventoryMode}
          unitLockSets={unitLockSets}
          onPrevMonth={() => setCalendarView((v) => stepMonth(v, -1))}
          onNextMonth={() => setCalendarView((v) => stepMonth(v, 1))}
          onSelectDate={handleSelectDate}
          onSetStep={(step) => {
            setSelectionStep(step);
            if (step === 'checkout') setCheckOutISO(null);
          }}
          onResetDates={handleResetDates}
        />

        {/* Step 3: Guest Information Form */}
        <form
          id="direct-booking-form"
          onSubmit={handleSubmitReservation}
          className="rounded-3xl border border-white/10 bg-ocean-card/70 p-6 sm:p-7"
        >
          <div className="flex items-center gap-2.5 mb-5">
            <User size={20} className="text-coastal-gold" />
            <h3 className="font-serif text-2xl font-semibold text-white">3. Your Guest Details</h3>
          </div>

          {!settings.onlineBookingEnabled && (
            <div className="mb-5 rounded-2xl border border-amber-400/30 bg-amber-500/15 p-4 text-sm text-amber-100">
              Online instant booking is temporarily paused. Please confirm your selected dates directly via WhatsApp or phone.
            </div>
          )}

          {errorMsg && (
            <div className="mb-5 flex items-start gap-3 rounded-2xl border border-rose-400/40 bg-rose-500/15 p-4 text-sm text-rose-100">
              <AlertTriangle size={18} className="text-rose-300 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/75 mb-1.5">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Kasun Perera"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep/80 px-4 py-3 text-sm text-white placeholder:text-sand-light/35 focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/75 mb-1.5">
                Phone / WhatsApp *
              </label>
              <input
                type="tel"
                required
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+94 77 123 4567"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep/80 px-4 py-3 text-sm text-white placeholder:text-sand-light/35 focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/75 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep/80 px-4 py-3 text-sm text-white placeholder:text-sand-light/35 focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/75 mb-1.5">
                Country / City
              </label>
              <input
                type="text"
                value={guestCountry}
                onChange={(e) => setGuestCountry(e.target.value)}
                placeholder="Sri Lanka / UK / Germany"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep/80 px-4 py-3 text-sm text-white placeholder:text-sand-light/35 focus:border-terracotta focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/75 mb-1.5">
                Estimated Check-in Time
              </label>
              <select
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep/80 px-4 py-3 text-sm text-white focus:border-terracotta focus:outline-none"
              >
                <option value="2:00 PM - 4:00 PM">2:00 PM - 4:00 PM (Standard)</option>
                <option value="4:00 PM - 6:00 PM">4:00 PM - 6:00 PM</option>
                <option value="6:00 PM - 8:00 PM">6:00 PM - 8:00 PM</option>
                <option value="8:00 PM - 11:30 PM">8:00 PM - 11:30 PM (Late Arrival)</option>
                <option value="Early check-in requested">Early check-in requested (subject to availability)</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/75 mb-1.5">
                Special Requests (Optional)
              </label>
              <textarea
                rows={3}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Breakfast preference, baby cot, airport transfer inquiry, honeymoon setup..."
                className="w-full rounded-xl border border-white/15 bg-ocean-deep/80 px-4 py-3 text-sm text-white placeholder:text-sand-light/35 focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div className="flex items-center gap-2 text-xs text-sand-light/70">
              <Lock size={14} className="text-coastal-gold shrink-0" />
              <span>Instant atomic date locking — pay at villa or via bank transfer.</span>
            </div>
            <button
              type="submit"
              disabled={isPending || !checkOutISO || hasLocalConflict || !settings.onlineBookingEnabled}
              className="btn-shimmer w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-7 py-3.5 text-sm font-bold text-white shadow-xl shadow-terracotta/30 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <CalendarCheck2 size={17} />
              {isPending ? 'Locking Your Dates...' : !checkOutISO ? 'Select Check-out Date First' : 'Reserve & Lock Dates Now →'}
            </button>
          </div>
        </form>
      </div>

      {/* Right Column: Sticky Live Reservation Summary */}
      <aside className="lg:col-span-4 rounded-3xl border border-terracotta/35 bg-gradient-to-b from-ocean-card to-ocean-slate p-6 sm:p-7 shadow-2xl lg:sticky lg:top-24">
        <span className="inline-block rounded-full bg-terracotta/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-coastal-gold mb-3">
          Live Reservation Summary
        </span>
        <h3 className="font-serif text-2xl font-semibold text-white mb-1">{selectedPkg.name}</h3>
        <p className="text-xs text-coastal-gold/90 mb-4">
          {activeInventoryMode === 'single_wing'
            ? '1 Suite Wing (Wing A or Wing B auto-assigned)'
            : 'Both Twin Suites (Wing A & Wing B booked together)'}
        </p>

        <div className="flex flex-col gap-3 border-y border-white/10 py-4 text-sm">
          <div className="flex justify-between gap-2">
            <span className="text-sand-light/70">Check in</span>
            <span className="font-semibold text-white">{formatDisplayDate(checkInISO)}</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-sand-light/70">Check out</span>
            <span className="font-semibold text-white">
              {checkOutISO ? formatDisplayDate(checkOutISO) : 'Select on calendar'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-sand-light/70">Stay Length</span>
            <span className="font-semibold text-white">
              {checkOutISO ? `${pricing.nights} ${pricing.nights === 1 ? 'Night' : 'Nights'}` : '—'}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-sand-light/70">Guests</span>
            <span className="font-semibold text-white">
              {adults} {adults === 1 ? 'Adult' : 'Adults'}
              {children > 0 ? ` + ${children} Child${children > 1 ? 'ren' : ''}` : ''}
            </span>
          </div>
        </div>

        {hasSeasonalOverride && pricing.breakdown.length > 0 && (
          <div className="border-b border-white/10 py-3">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-coastal-gold mb-2">
              <Sparkles size={12} />
              Nightly Rate Breakdown
            </div>
            <div className="max-h-28 overflow-y-auto flex flex-col gap-1 pr-1 text-xs">
              {pricing.breakdown.map((b) => (
                <div key={b.date} className="flex justify-between text-sand-light/75">
                  <span>
                    {formatShortDate(b.date)}
                    {b.label ? ` (${b.label})` : ''}
                  </span>
                  <span className="font-medium text-white">
                    {b.rate !== null ? `${settings.currency} ${b.rate.toLocaleString()}` : 'Quote'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="py-5">
          <span className="block text-xs uppercase tracking-wider text-sand-light/65 mb-1">
            Estimated Direct Total
          </span>
          <div className="font-serif text-3xl font-bold text-coastal-gold">
            {!checkOutISO
              ? 'Select Check-out'
              : pricing.totalAmount !== null
              ? `${settings.currency} ${pricing.totalAmount.toLocaleString()}`
              : 'Custom Direct Quote'}
          </div>
          <p className="text-xs text-sand-light/65 mt-1.5 leading-relaxed">{policyNote}</p>
        </div>

        {hasLocalConflict && (
          <div className="mb-4 rounded-xl border border-rose-400/35 bg-rose-500/15 p-3 text-xs text-rose-200">
            Selected dates are unavailable for {selectedPkg.name}. Please choose open nights on the calendar.
          </div>
        )}

        <div className="flex flex-col gap-3">
          <button
            type="submit"
            form="direct-booking-form"
            disabled={isPending || !checkOutISO || hasLocalConflict || !settings.onlineBookingEnabled}
            className="btn-shimmer inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-terracotta/25 transition-all hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <CalendarCheck2 size={16} />
            {isPending ? 'Confirming...' : !checkOutISO ? 'Pick Check-out Date' : 'Complete Reservation →'}
          </button>

          <a
            href={waInquiryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition-all hover:border-coastal-gold hover:text-coastal-gold"
          >
            <MessageCircle size={15} />
            Ask via WhatsApp First
          </a>

          {settings.bookingUrl && (
            <a
              href={bookingComUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full border border-white/15 bg-white/[0.02] px-6 py-2.5 text-xs font-semibold text-sand-light/80 transition-all hover:border-coastal-gold hover:text-coastal-gold"
            >
              View on Booking.com
            </a>
          )}

          <a
            href={`tel:${settings.phone.replace(/\s+/g, '')}`}
            className="inline-flex items-center justify-center gap-1.5 text-center text-xs text-sand-light/70 hover:text-coastal-gold pt-1"
          >
            <Phone size={12} />
            Or call {settings.displayPhone} directly
          </a>
        </div>
      </aside>

      {/* Sticky Mobile Bottom Booking Bar — hides smoothly when footer enters view */}
      <div
        className={`lg:hidden fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-[#0b1520]/96 backdrop-blur-xl px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(0,0,0,0.45)] transition-all duration-300 ${
          footerInView
            ? 'translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
        <div className="mx-auto max-w-[1240px] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-sand-light/70 truncate">
              {formatShortDate(checkInISO)} &rarr;{' '}
              {checkOutISO ? formatShortDate(checkOutISO) : 'Pick checkout'}
              {checkOutISO ? ` • ${pricing.nights}n` : ''}
            </div>
            <div className="font-serif text-lg font-bold text-coastal-gold leading-tight truncate">
              {!checkOutISO
                ? 'Select Dates'
                : pricing.totalAmount !== null
                ? `${settings.currency} ${pricing.totalAmount.toLocaleString()}`
                : 'Direct Quote'}
            </div>
          </div>

          {!checkOutISO ? (
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('booking-calendar-card')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="shrink-0 rounded-full bg-lagoon px-5 py-3 text-xs font-bold text-white shadow-lg active:scale-95 transition-transform cursor-pointer"
            >
              Pick Check-out
            </button>
          ) : !guestName.trim() || !guestPhone.trim() ? (
            <button
              type="button"
              onClick={() =>
                document
                  .getElementById('direct-booking-form')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="btn-shimmer shrink-0 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-5 py-3 text-xs font-bold text-white shadow-lg shadow-terracotta/30 active:scale-95 transition-transform cursor-pointer"
            >
              Enter Details &rarr;
            </button>
          ) : (
            <button
              type="submit"
              form="direct-booking-form"
              disabled={isPending || hasLocalConflict || !settings.onlineBookingEnabled}
              className="btn-shimmer shrink-0 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-5 py-3 text-xs font-bold text-white shadow-lg shadow-terracotta/30 disabled:opacity-50 active:scale-95 transition-transform cursor-pointer"
            >
              {isPending ? 'Locking...' : 'Reserve Now →'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

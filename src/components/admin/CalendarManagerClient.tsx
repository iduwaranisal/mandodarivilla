'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Trash2,
} from 'lucide-react';
import { createDateBlockAction, deleteDateBlockAction } from '@/actions/booking';
import { addDaysISO, formatDisplayDate } from '@/lib/dates';
import type { BookingDoc, DateBlockDoc, LockedDateInfo } from '@/types/villa';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function makeISODate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

interface CalendarManagerClientProps {
  lockedDetails: LockedDateInfo[];
  bookings: BookingDoc[];
  dateBlocks: DateBlockDoc[];
  todayISO: string;
}

export default function CalendarManagerClient({
  lockedDetails,
  bookings,
  dateBlocks,
  todayISO,
}: CalendarManagerClientProps) {
  const router = useRouter();
  const [todayY, todayM] = todayISO.split('-').map(Number);
  const [view, setView] = useState({ year: todayY, month: todayM - 1 });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  // Date Block form
  const [startDate, setStartDate] = useState(addDaysISO(todayISO, 1));
  const [endDate, setEndDate] = useState(addDaysISO(todayISO, 2));
  const [reason, setReason] = useState('');
  const [blockType, setBlockType] = useState<'maintenance' | 'owner_use' | 'ota_sync' | 'other'>('ota_sync');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const lockByDate = useMemo(() => {
    const map = new Map<string, LockedDateInfo>();
    for (const item of lockedDetails) {
      map.set(item.date, item);
    }
    return map;
  }, [lockedDetails]);

  const bookingById = useMemo(() => {
    const map = new Map<string, BookingDoc>();
    for (const b of bookings) map.set(b.id, b);
    return map;
  }, [bookings]);

  const blockById = useMemo(() => {
    const map = new Map<string, DateBlockDoc>();
    for (const bl of dateBlocks) map.set(bl.id, bl);
    return map;
  }, [dateBlocks]);

  const stepMonth = (delta: number) => {
    const dt = new Date(Date.UTC(view.year, view.month + delta, 1));
    setView({ year: dt.getUTCFullYear(), month: dt.getUTCMonth() });
  };

  const secondMonth = useMemo(() => {
    const dt = new Date(Date.UTC(view.year, view.month + 1, 1));
    return { year: dt.getUTCFullYear(), month: dt.getUTCMonth() };
  }, [view]);

  const handleCreateBlock = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await createDateBlockAction({
        startDate,
        endDate,
        reason: reason || 'Blocked by Admin',
        blockType,
        notes,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setReason('');
      setNotes('');
      setFeedback({
        type: 'ok',
        text: `Blocked ${res.data.nights} night(s) from ${res.data.startDate} to ${res.data.endDate}.`,
      });
      router.refresh();
    });
  };

  const handleDeleteBlock = (block: DateBlockDoc) => {
    if (!confirm(`Unblock "${block.reason}" (${block.startDate} → ${block.endDate})?`)) return;
    startTransition(async () => {
      const res = await deleteDateBlockAction(block.id);
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setFeedback({ type: 'ok', text: `Released block "${block.reason}".` });
      router.refresh();
    });
  };

  const selectedLock = selectedDay ? lockByDate.get(selectedDay) : undefined;
  const selectedBooking =
    selectedLock?.lockType === 'booking' ? bookingById.get(selectedLock.refId) : undefined;
  const selectedBlock =
    selectedLock?.lockType === 'block' ? blockById.get(selectedLock.refId) : undefined;

  const renderMonthGrid = (year: number, month: number) => {
    const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const spacers = Array.from({ length: firstDay });
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    return (
      <div className="rounded-3xl border border-white/10 bg-ocean-card/85 p-5">
        <h2 className="font-serif text-xl font-semibold text-white mb-4">
          {MONTHS[month]} {year}
        </h2>
        <div className="grid grid-cols-7 gap-1.5 text-center mb-2">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <span key={d} className="text-[11px] font-bold uppercase text-sand-light/50 py-1">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {spacers.map((_, i) => (
            <span key={`sp-${i}`} />
          ))}
          {days.map((day) => {
            const iso = makeISODate(year, month, day);
            const lock = lockByDate.get(iso);
            const isToday = iso === todayISO;
            const isSelected = iso === selectedDay;

            let cellStyle =
              'bg-emerald-500/10 border-emerald-400/20 text-emerald-100 hover:border-emerald-300/60';
            if (lock?.lockType === 'booking') {
              cellStyle =
                lock.status === 'pending'
                  ? 'bg-amber-500/20 border-amber-400/40 text-amber-100 hover:border-amber-300'
                  : 'bg-terracotta/30 border-terracotta/60 text-white hover:border-coastal-gold';
            } else if (lock?.lockType === 'block') {
              cellStyle = 'bg-rose-500/25 border-rose-400/50 text-rose-100 hover:border-rose-300';
            }

            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  setSelectedDay(iso);
                  if (!lock) {
                    setStartDate(iso);
                    setEndDate(addDaysISO(iso, 1));
                  }
                }}
                title={lock ? `${lock.lockType.toUpperCase()}: ${lock.label || ''}` : 'Available'}
                className={`relative aspect-square rounded-xl border p-1 flex flex-col items-center justify-center text-xs font-semibold transition-all cursor-pointer ${cellStyle} ${
                  isSelected ? 'ring-2 ring-coastal-gold scale-[1.04]' : ''
                } ${isToday ? 'outline outline-1 outline-white/70' : ''}`}
              >
                <span>{day}</span>
                {lock && (
                  <span className="text-[8px] leading-none truncate max-w-full opacity-85 mt-0.5">
                    {lock.lockType === 'block' ? 'BLOCK' : lock.label?.split(' ')[0]}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coastal-gold">
            Live Night-Lock Matrix
          </span>
          <h1 className="font-serif text-3xl font-semibold text-white mt-1">
            Availability Calendar &amp; Date Blocks
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepMonth(-1)}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/5 text-white hover:border-terracotta cursor-pointer"
            aria-label="Previous Month"
          >
            <ChevronLeft size={18} />
          </button>
          <button
            type="button"
            onClick={() => setView({ year: todayY, month: todayM - 1 })}
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:border-coastal-gold cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => stepMonth(1)}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/15 bg-white/5 text-white hover:border-terracotta cursor-pointer"
            aria-label="Next Month"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-sand-light/80">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-emerald-500/25 border border-emerald-400/40" />
          Available Night
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-terracotta/40 border border-terracotta" />
          Confirmed / Active Booking
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-amber-500/30 border border-amber-400" />
          Pending Booking (Locked)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-rose-500/35 border border-rose-400" />
          Admin Date Block
        </span>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-100'
          }`}
        >
          {feedback.type === 'ok' ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Two Months Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {renderMonthGrid(view.year, view.month)}
        {renderMonthGrid(secondMonth.year, secondMonth.month)}
      </div>

      {/* Selected Day Inspector + Block Form */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Inspector */}
        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-ocean-card/85 p-6">
          <h3 className="font-serif text-xl font-semibold text-white mb-3">
            {selectedDay ? formatDisplayDate(selectedDay) : 'Tap Any Date Above'}
          </h3>

          {!selectedDay && (
            <p className="text-sm text-sand-light/65">
              Select a date on the calendar to inspect its reservation/block details or pre-fill the date blocker.
            </p>
          )}

          {selectedDay && !selectedLock && (
            <div className="flex flex-col gap-3">
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                This night is <strong>Open &amp; Available</strong> for booking.
              </div>
              <Link
                href="/admin/bookings?new=1"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-sm font-bold text-white"
              >
                <CalendarPlus size={15} />
                Create Manual Booking
              </Link>
            </div>
          )}

          {selectedBooking && (
            <div className="rounded-2xl border border-terracotta/35 bg-ocean-deep/75 p-4 flex flex-col gap-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-coastal-gold">
                  {selectedBooking.reference}
                </span>
                <span className="text-xs uppercase font-bold text-emerald-300">
                  {selectedBooking.status}
                </span>
              </div>
              <div className="font-semibold text-white text-base">{selectedBooking.guestName}</div>
              <div className="text-xs text-sand-light/75">
                {selectedBooking.packageName} &bull; {selectedBooking.guestPhone}
              </div>
              <div className="text-xs text-sand-light/70">
                {selectedBooking.checkIn} &rarr; {selectedBooking.checkOut} ({selectedBooking.nights}n)
              </div>
              <Link
                href="/admin/bookings"
                className="mt-2 inline-flex text-xs font-semibold text-coastal-gold hover:text-terracotta"
              >
                Open in Bookings Manager &rarr;
              </Link>
            </div>
          )}

          {selectedBlock && (
            <div className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 flex flex-col gap-2 text-sm">
              <div className="font-semibold text-white">{selectedBlock.reason}</div>
              <div className="text-xs text-rose-200">
                {selectedBlock.startDate} &rarr; {selectedBlock.endDate} ({selectedBlock.nights} night(s))
              </div>
              {selectedBlock.notes && (
                <p className="text-xs text-sand-light/75">{selectedBlock.notes}</p>
              )}
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDeleteBlock(selectedBlock)}
                className="mt-2 inline-flex items-center justify-center gap-1.5 rounded-full border border-rose-300/40 bg-rose-500/20 px-4 py-2 text-xs font-bold text-rose-100 hover:bg-rose-500/35 cursor-pointer"
              >
                <Trash2 size={13} />
                Remove Block &amp; Reopen Dates
              </button>
            </div>
          )}
        </div>

        {/* Add Date Block Form */}
        <form
          onSubmit={handleCreateBlock}
          className="lg:col-span-7 rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4"
        >
          <div className="flex items-center gap-2">
            <Lock size={18} className="text-coastal-gold" />
            <h3 className="font-serif text-xl font-semibold text-white">
              Block Dates (OTA Sync / Maintenance / Owner Use)
            </h3>
          </div>
          <p className="text-xs text-sand-light/65">
            Blocked nights are atomically locked in MongoDB so guests cannot book them. Blocks cannot overwrite existing bookings.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                First Blocked Night *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (e.target.value >= endDate) {
                    setEndDate(addDaysISO(e.target.value, 1));
                  }
                }}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Reopen / Checkout Date *
              </label>
              <input
                type="date"
                required
                min={addDaysISO(startDate, 1)}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Block Type
              </label>
              <select
                value={blockType}
                onChange={(e) =>
                  setBlockType(e.target.value as 'maintenance' | 'owner_use' | 'ota_sync' | 'other')
                }
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              >
                <option value="ota_sync">Booking.com / Airbnb Sync</option>
                <option value="maintenance">Maintenance / Pool Service</option>
                <option value="owner_use">Owner / Family Stay</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Reason Label *
              </label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Booking.com Guest / Pool Maintenance"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional reference details"
              className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="rounded-full bg-gradient-to-br from-rose-500 to-rose-700 px-6 py-2.5 text-sm font-bold text-white shadow-lg disabled:opacity-50 cursor-pointer"
            >
              {isPending ? 'Locking Dates...' : 'Block Selected Dates'}
            </button>
          </div>
        </form>
      </div>

      {/* All Date Blocks List */}
      <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6">
        <h3 className="font-serif text-xl font-semibold text-white mb-4">
          All Active Date Blocks ({dateBlocks.length})
        </h3>
        {dateBlocks.length === 0 ? (
          <p className="text-sm text-sand-light/60">No date blocks currently set.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {dateBlocks.map((bl) => (
              <div
                key={bl.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-white text-sm truncate">{bl.reason}</div>
                  <div className="text-xs text-rose-200 mt-0.5">
                    {bl.startDate} &rarr; {bl.endDate} ({bl.nights}n)
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-rose-300/75 mt-1">
                    {bl.blockType.replace('_', ' ')}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleDeleteBlock(bl)}
                  title="Unblock Dates"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-rose-300/30 bg-rose-500/20 text-rose-100 hover:bg-rose-500/40 cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

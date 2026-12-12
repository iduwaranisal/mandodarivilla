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
import ChannelSyncPanel from '@/components/admin/ChannelSyncPanel';
import { formatUnitsBadge } from '@/lib/availability';
import { addDaysISO, formatDisplayDate } from '@/lib/dates';
import type {
  BlockScope,
  BookingDoc,
  ChannelSyncConfig,
  DateBlockDoc,
  LockedDateInfo,
} from '@/types/villa';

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
  channelSync: ChannelSyncConfig;
  todayISO: string;
}

export default function CalendarManagerClient({
  lockedDetails,
  bookings,
  dateBlocks,
  channelSync,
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
  const [scope, setScope] = useState<BlockScope>('entire_villa');
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const locksByDate = useMemo(() => {
    const map = new Map<string, LockedDateInfo[]>();
    for (const item of lockedDetails) {
      const list = map.get(item.date) ?? [];
      list.push(item);
      map.set(item.date, list);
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
        scope,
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
        text: `Blocked ${formatUnitsBadge(res.data.assignedUnits)} for ${res.data.nights} night(s) (${res.data.startDate} → ${res.data.endDate}).`,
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

  const selectedLocks = useMemo(
    () => (selectedDay ? locksByDate.get(selectedDay) ?? [] : []),
    [selectedDay, locksByDate]
  );
  const selectedUniqueBookings = useMemo(() => {
    const seen = new Set<string>();
    const list: BookingDoc[] = [];
    for (const l of selectedLocks) {
      if (l.lockType === 'booking' && !seen.has(l.refId)) {
        seen.add(l.refId);
        const b = bookingById.get(l.refId);
        if (b) list.push(b);
      }
    }
    return list;
  }, [selectedLocks, bookingById]);

  const selectedUniqueBlocks = useMemo(() => {
    const seen = new Set<string>();
    const list: DateBlockDoc[] = [];
    for (const l of selectedLocks) {
      if (l.lockType === 'block' && !seen.has(l.refId)) {
        seen.add(l.refId);
        const bl = blockById.get(l.refId);
        if (bl) list.push(bl);
      }
    }
    return list;
  }, [selectedLocks, blockById]);

  const renderMonthGrid = (year: number, month: number) => {
    const firstDay = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const spacers = Array.from({ length: firstDay });
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    return (
      <div className="rounded-3xl border border-white/10 bg-ocean-card/85 p-3.5 sm:p-5">
        <h2 className="font-serif text-xl font-semibold text-white mb-3.5 sm:mb-4">
          {MONTHS[month]} {year}
        </h2>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center mb-1.5 sm:mb-2">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <span key={d} className="text-[10.5px] sm:text-[11px] font-bold uppercase text-sand-light/50 py-1">
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {spacers.map((_, i) => (
            <span key={`sp-${i}`} />
          ))}
          {days.map((day) => {
            const iso = makeISODate(year, month, day);
            const dayLocks = locksByDate.get(iso) ?? [];
            const lockA = dayLocks.find((l) => l.resourceKey === 'wing_a');
            const lockB = dayLocks.find((l) => l.resourceKey === 'wing_b');
            const occupiedCount = (lockA ? 1 : 0) + (lockB ? 1 : 0);
            const hasBlock = dayLocks.some((l) => l.lockType === 'block');
            const isToday = iso === todayISO;
            const isSelected = iso === selectedDay;

            let cellStyle =
              'bg-emerald-500/10 border-emerald-400/20 text-emerald-100 hover:border-emerald-300/60';
            if (occupiedCount === 1) {
              cellStyle = hasBlock
                ? 'bg-rose-500/15 border-amber-400/45 text-amber-100 hover:border-amber-300'
                : 'bg-amber-500/20 border-amber-400/45 text-amber-100 hover:border-amber-300';
            } else if (occupiedCount === 2) {
              cellStyle = hasBlock
                ? 'bg-rose-500/25 border-rose-400/55 text-rose-100 hover:border-rose-300'
                : 'bg-terracotta/35 border-terracotta/65 text-white hover:border-coastal-gold';
            }

            const tooltip =
              occupiedCount === 0
                ? '2/2 Rooms Open'
                : `R1: ${lockA ? lockA.label || lockA.lockType : 'Open'} | R2: ${lockB ? lockB.label || lockB.lockType : 'Open'}`;

            return (
              <button
                key={day}
                type="button"
                onClick={() => {
                  setSelectedDay(iso);
                  if (occupiedCount < 2) {
                    setStartDate(iso);
                    setEndDate(addDaysISO(iso, 1));
                  }
                }}
                title={tooltip}
                className={`relative aspect-square rounded-xl border p-1 flex flex-col items-center justify-center text-xs font-semibold transition-all cursor-pointer ${cellStyle} ${
                  isSelected ? 'ring-2 ring-coastal-gold scale-[1.04]' : ''
                } ${isToday ? 'outline outline-1 outline-white/70' : ''}`}
              >
                <span>{day}</span>
                {/* R1 & R2 room indicator dots */}
                <span className="flex items-center gap-1 mt-0.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      lockA
                        ? lockA.lockType === 'block'
                          ? 'bg-rose-400'
                          : 'bg-terracotta'
                        : 'bg-emerald-400/60'
                    }`}
                  />
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      lockB
                        ? lockB.lockType === 'block'
                          ? 'bg-rose-400'
                          : 'bg-terracotta'
                        : 'bg-emerald-400/60'
                    }`}
                  />
                </span>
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
            2-Room Live Night-Lock Matrix (Room 1 + Room 2)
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

      {/* 2-Way Booking.com & Airbnb iCal Channel Sync */}
      <ChannelSyncPanel initialConfig={channelSync} />

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-sand-light/80">
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-emerald-500/25 border border-emerald-400/40" />
          Both Rooms Open (2/2)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-amber-500/30 border border-amber-400" />
          1 Room Booked • 1 Room Free
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-3 rounded bg-terracotta/45 border border-terracotta" />
          Full Villa / Both Rooms Booked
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
        <div className="lg:col-span-5 rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-3">
          <h3 className="font-serif text-xl font-semibold text-white">
            {selectedDay ? formatDisplayDate(selectedDay) : 'Tap Any Date Above'}
          </h3>

          {!selectedDay && (
            <p className="text-sm text-sand-light/65">
              Select a date to see Room 1 (Wing A) and Room 2 (Wing B) occupancy or pre-fill the blocker.
            </p>
          )}

          {selectedDay && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              {(['wing_a', 'wing_b'] as const).map((unit) => {
                const l = selectedLocks.find((x) => x.resourceKey === unit);
                return (
                  <div
                    key={unit}
                    className={`rounded-xl border px-3 py-2 ${
                      l
                        ? l.lockType === 'block'
                          ? 'border-rose-400/35 bg-rose-500/10 text-rose-100'
                          : 'border-terracotta/40 bg-terracotta/15 text-white'
                        : 'border-emerald-400/30 bg-emerald-500/10 text-emerald-200'
                    }`}
                  >
                    <div className="font-bold uppercase tracking-wider text-[10px] opacity-80">
                      {unit === 'wing_a' ? 'Room 1 (Wing A)' : 'Room 2 (Wing B)'}
                    </div>
                    <div className="truncate font-semibold mt-0.5">
                      {l ? l.label || l.lockType : 'Available'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {selectedUniqueBookings.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-terracotta/35 bg-ocean-deep/75 p-4 flex flex-col gap-1.5 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-coastal-gold">{b.reference}</span>
                <span className="text-[11px] font-bold text-emerald-300 uppercase">{b.status}</span>
              </div>
              <div className="font-semibold text-white">
                {b.guestName} &bull;{' '}
                <span className="text-xs text-coastal-gold">{formatUnitsBadge(b.assignedUnits)}</span>
              </div>
              <div className="text-xs text-sand-light/75">
                {b.packageName} &bull; {b.guestPhone}
              </div>
              <div className="text-xs text-sand-light/65">
                {b.checkIn} &rarr; {b.checkOut} ({b.nights}n)
              </div>
              <Link
                href="/admin/bookings"
                className="mt-1 inline-flex text-xs font-semibold text-coastal-gold hover:text-terracotta"
              >
                Manage in Bookings &rarr;
              </Link>
            </div>
          ))}

          {selectedUniqueBlocks.map((bl) => (
            <div
              key={bl.id}
              className="rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 flex flex-col gap-1.5 text-sm"
            >
              <div className="font-semibold text-white">
                {bl.reason} &bull;{' '}
                <span className="text-xs text-rose-200">{formatUnitsBadge(bl.assignedUnits)}</span>
              </div>
              <div className="text-xs text-rose-200">
                {bl.startDate} &rarr; {bl.endDate} ({bl.nights}n)
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleDeleteBlock(bl)}
                className="mt-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-rose-300/40 bg-rose-500/20 px-4 py-1.5 text-xs font-bold text-rose-100 hover:bg-rose-500/35 cursor-pointer"
              >
                <Trash2 size={13} />
                Remove Block
              </button>
            </div>
          ))}

          {selectedDay && selectedLocks.length < 2 && (
            <Link
              href="/admin/bookings?new=1"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-terracotta px-5 py-2.5 text-sm font-bold text-white mt-1"
            >
              <CalendarPlus size={15} />
              Add Manual Booking
            </Link>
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
              Block Dates (Full Villa or Single Room)
            </h3>
          </div>
          <p className="text-xs text-sand-light/65">
            Block the entire villa (both rooms) or just one room (e.g. AC service in Room 1 while Room 2 stays open).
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
                Block Scope
              </label>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value as BlockScope)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              >
                <option value="entire_villa">Entire Villa (Both Room 1 &amp; Room 2)</option>
                <option value="wing_a">Room 1 (Wing A) Only</option>
                <option value="wing_b">Room 2 (Wing B) Only</option>
              </select>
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
                <option value="maintenance">Maintenance / Service</option>
                <option value="owner_use">Owner / Family Stay</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Reason Label *
              </label>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Airbnb Booking / Room 1 AC Service"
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
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-semibold text-white text-sm truncate">{bl.reason}</span>
                    {bl.externalSource === 'booking_com' && (
                      <span className="rounded-full bg-sky-500/20 border border-sky-400/35 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                        Booking.com iCal
                      </span>
                    )}
                    {bl.externalSource === 'airbnb' && (
                      <span className="rounded-full bg-rose-500/25 border border-rose-400/45 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                        Airbnb iCal
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-rose-200 mt-0.5">
                    {bl.startDate} &rarr; {bl.endDate} ({bl.nights}n)
                  </div>
                  <div className="text-[11px] uppercase tracking-wider text-rose-300/80 mt-1">
                    {formatUnitsBadge(bl.assignedUnits)} &bull; {bl.blockType.replace('_', ' ')}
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

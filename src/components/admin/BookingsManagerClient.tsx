'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Edit3,
  ExternalLink,
  MessageCircle,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  createManualBookingAction,
  deleteBookingAction,
  updateBookingAction,
} from '@/actions/booking';
import {
  formatUnitsBadge,
  isRangeAvailableForMode,
  type UnitLockSets,
} from '@/lib/availability';
import {
  addDaysISO,
  calculateStayPricing,
  formatDisplayDate,
} from '@/lib/dates';
import type {
  BookingDoc,
  BookingSource,
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
  SeasonalRateDoc,
  SiteSettings,
  UnitLocksMap,
  VillaPackageDoc,
  VillaUnitKey,
} from '@/types/villa';

interface BookingsManagerClientProps {
  bookings: BookingDoc[];
  packages: VillaPackageDoc[];
  seasonalRates: SeasonalRateDoc[];
  unitLocks: UnitLocksMap;
  settings: SiteSettings;
  todayISO: string;
  openNewByDefault?: boolean;
}

function sourceBadgeMeta(source: BookingSource, isOtaSynced?: boolean): { label: string; cls: string } {
  switch (source) {
    case 'website':
      return {
        label: 'Website Direct',
        cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
      };
    case 'booking_com':
      return {
        label: isOtaSynced ? 'Booking.com • iCal' : 'Booking.com',
        cls: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
      };
    case 'airbnb':
      return {
        label: isOtaSynced ? 'Airbnb • iCal' : 'Airbnb',
        cls: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
      };
    case 'whatsapp':
      return {
        label: 'WhatsApp',
        cls: 'bg-green-500/15 text-green-300 border-green-400/35',
      };
    case 'manual':
      return {
        label: 'Manual / Walk-in',
        cls: 'bg-amber-500/15 text-amber-200 border-amber-400/35',
      };
    default:
      return {
        label: 'Other',
        cls: 'bg-white/10 text-sand-light/80 border-white/20',
      };
  }
}

function statusPill(status: BookingStatus) {
  switch (status) {
    case 'confirmed':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30';
    case 'checked_in':
      return 'bg-sky-500/15 text-sky-300 border-sky-400/30';
    case 'checked_out':
      return 'bg-slate-500/20 text-slate-300 border-slate-400/30';
    case 'cancelled':
      return 'bg-rose-500/15 text-rose-300 border-rose-400/30';
    default:
      return 'bg-amber-500/15 text-amber-300 border-amber-400/30';
  }
}

export default function BookingsManagerClient({
  bookings,
  packages,
  seasonalRates,
  unitLocks,
  settings,
  todayISO,
  openNewByDefault = false,
}: BookingsManagerClientProps) {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | BookingSource>('all');

  const [showNewModal, setShowNewModal] = useState(openNewByDefault);
  const [editingBooking, setEditingBooking] = useState<BookingDoc | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const sourceCounts = useMemo(() => {
    const counts = {
      all: bookings.length,
      website: 0,
      booking_com: 0,
      airbnb: 0,
      manual: 0,
      whatsapp: 0,
      other: 0,
    };
    for (const b of bookings) {
      counts[b.source] = (counts[b.source] || 0) + 1;
    }
    return counts;
  }, [bookings]);

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && b.source !== sourceFilter) return false;
      if (q) {
        const hay = `${b.reference} ${b.guestName} ${b.guestPhone} ${b.guestEmail} ${b.packageName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, search, statusFilter, sourceFilter]);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  };

  const handleQuickStatus = (booking: BookingDoc, nextStatus: BookingStatus) => {
    startTransition(async () => {
      const res = await updateBookingAction({
        bookingId: booking.id,
        status: nextStatus,
      });
      if (!res.ok) {
        showToast('err', res.error);
      } else {
        showToast('ok', `Booking ${booking.reference} updated to ${nextStatus.replace('_', ' ')}.`);
        router.refresh();
      }
    });
  };

  const handleDelete = (booking: BookingDoc) => {
    if (!confirm(`Permanently delete booking ${booking.reference} (${booking.guestName})? Its dates will be released.`)) {
      return;
    }
    startTransition(async () => {
      const res = await deleteBookingAction(booking.id);
      if (!res.ok) {
        showToast('err', res.error);
      } else {
        showToast('ok', `Deleted booking ${booking.reference}.`);
        router.refresh();
      }
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-coastal-gold">
            Reservations &amp; Manual Bookings
          </span>
          <h1 className="font-serif text-3xl font-semibold text-white mt-1">
            Bookings Management
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowNewModal(true)}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-terracotta/25 hover:-translate-y-0.5 transition-all cursor-pointer"
        >
          <CalendarPlus size={16} />
          Add Manual Booking
        </button>
      </div>

      {toast && (
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            toast.type === 'ok'
              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-100'
          }`}
        >
          {toast.type === 'ok' ? <CheckCircle2 size={17} /> : <AlertTriangle size={17} />}
          <span>{toast.text}</span>
        </div>
      )}

      {/* Quick Channel Filter Chips (Clear Visual Separation by Source!) */}
      <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto no-scrollbar">
        <div className="flex sm:flex-wrap gap-2 w-max sm:w-auto">
          {(
            [
              { id: 'all', label: `All Bookings (${sourceCounts.all})` },
              { id: 'website', label: `Website Direct (${sourceCounts.website})` },
              { id: 'airbnb', label: `Airbnb (${sourceCounts.airbnb})` },
              { id: 'booking_com', label: `Booking.com (${sourceCounts.booking_com})` },
              { id: 'manual', label: `Manual (${sourceCounts.manual})` },
              { id: 'whatsapp', label: `WhatsApp (${sourceCounts.whatsapp})` },
            ] as { id: 'all' | BookingSource; label: string }[]
          ).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setSourceFilter(chip.id)}
              className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold border transition-all cursor-pointer ${
                sourceFilter === chip.id
                  ? 'bg-terracotta border-terracotta text-white shadow-md shadow-terracotta/25'
                  : 'bg-white/5 border-white/10 text-sand-light/80 hover:border-coastal-gold/40 hover:text-white'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="rounded-2xl border border-white/10 bg-ocean-card/80 p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sand-light/45" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by reference, guest name, phone, email..."
            className="w-full rounded-xl border border-white/15 bg-ocean-deep/80 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-sand-light/40 focus:border-terracotta focus:outline-none"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
          className="rounded-xl border border-white/15 bg-ocean-deep/80 px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="checked_in">Checked In</option>
          <option value="checked_out">Checked Out</option>
          <option value="cancelled">Cancelled</option>
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as 'all' | BookingSource)}
          className="rounded-xl border border-white/15 bg-ocean-deep/80 px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
        >
          <option value="all">All Sources</option>
          <option value="website">Website</option>
          <option value="manual">Manual / Walk-in</option>
          <option value="whatsapp">WhatsApp</option>
          <option value="booking_com">Booking.com</option>
          <option value="airbnb">Airbnb</option>
          <option value="other">Other</option>
        </select>
      </div>

      {/* Bookings Responsive View: Mobile Cards + Desktop Table */}
      <div className="rounded-3xl border border-white/10 bg-ocean-card/80 overflow-hidden">
        {filteredBookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-sand-light/60">
            No bookings match your current filters.
          </div>
        ) : (
          <>
            {/* Mobile Card List (< 768px) */}
            <div className="md:hidden divide-y divide-white/10">
              {filteredBookings.map((b) => {
                const srcMeta = sourceBadgeMeta(b.source, b.isOtaSynced);
                const cleanPhone = !b.isOtaSynced ? b.guestPhone.replace(/[^\d+]/g, '') : '';
                const waLink = cleanPhone
                  ? `https://api.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(
                      `Hello ${b.guestName}, regarding your reservation ${b.reference} at ${settings.name} (${b.checkIn} to ${b.checkOut}):`
                    )}`
                  : null;

                return (
                  <div key={b.id} className="p-4 flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-coastal-gold">
                            {b.reference}
                          </span>
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${srcMeta.cls}`}>
                            {srcMeta.label}
                          </span>
                          <span className="rounded-full bg-coastal-gold/15 border border-coastal-gold/30 px-2 py-0.5 text-[10px] font-bold text-coastal-gold">
                            {formatUnitsBadge(b.assignedUnits)}
                          </span>
                        </div>
                        <div className="font-semibold text-white text-base mt-1 truncate">
                          {b.guestName}
                        </div>
                        <div className="text-xs text-sand-light/65">{b.guestPhone}</div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-semibold text-coastal-gold text-sm">
                          {b.isOtaSynced
                            ? 'OTA Managed'
                            : b.totalAmount !== null
                            ? `${b.currency} ${b.totalAmount.toLocaleString()}`
                            : 'Quote'}
                        </div>
                        <div className="text-[11px] text-sand-light/60 capitalize">
                          {b.isOtaSynced ? 'Auto-Synced' : b.paymentStatus}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-ocean-deep/70 border border-white/10 px-3 py-2 text-xs text-sand-light/85 flex items-center justify-between gap-2">
                      <span>
                        {formatDisplayDate(b.checkIn)} &rarr; {formatDisplayDate(b.checkOut)}
                      </span>
                      <span className="shrink-0 font-semibold text-white">
                        {b.nights}n{!b.isOtaSynced ? ` • ${b.adults}A${b.children > 0 ? `+${b.children}C` : ''}` : ''}
                      </span>
                    </div>

                    {b.isOtaSynced ? (
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[10px] font-bold uppercase text-emerald-300">
                          <RefreshCw size={11} />
                          Synced • Dates Locked
                        </span>
                        <div className="flex items-center gap-2">
                          {b.externalUrl && (
                            <a
                              href={b.externalUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white"
                            >
                              Details <ExternalLink size={12} />
                            </a>
                          )}
                          <Link
                            href="/admin/calendar"
                            className="inline-flex items-center gap-1 rounded-xl border border-coastal-gold/30 bg-coastal-gold/10 px-3 py-1.5 text-xs font-semibold text-coastal-gold"
                          >
                            Calendar
                          </Link>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <select
                          disabled={isPending}
                          value={b.status}
                          onChange={(e) => handleQuickStatus(b, e.target.value as BookingStatus)}
                          className={`flex-1 rounded-full border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider bg-ocean-deep focus:outline-none cursor-pointer ${statusPill(
                            b.status
                          )}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="checked_in">Checked In</option>
                          <option value="checked_out">Checked Out</option>
                          <option value="cancelled">Cancelled</option>
                        </select>

                        <div className="inline-flex items-center gap-1.5 shrink-0">
                          {waLink && (
                            <a
                              href={waLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="WhatsApp"
                              className="grid h-9 w-9 place-items-center rounded-xl border border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                            >
                              <MessageCircle size={15} />
                            </a>
                          )}
                          <button
                            type="button"
                            title="Edit"
                            onClick={() => setEditingBooking(b)}
                            className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 bg-white/5 text-sand-light cursor-pointer"
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            type="button"
                            title="Delete"
                            disabled={isPending}
                            onClick={() => handleDelete(b)}
                            className="grid h-9 w-9 place-items-center rounded-xl border border-rose-400/25 bg-rose-500/10 text-rose-300 cursor-pointer"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= 768px) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-ocean-deep/60 border-b border-white/10 text-[11px] uppercase tracking-wider text-sand-light/60">
                  <tr>
                    <th className="px-4 py-3.5">Ref &amp; Channel</th>
                    <th className="px-4 py-3.5">Guest</th>
                    <th className="px-4 py-3.5">Stay &amp; Room</th>
                    <th className="px-4 py-3.5">Payment</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredBookings.map((b) => {
                    const srcMeta = sourceBadgeMeta(b.source, b.isOtaSynced);
                    const cleanPhone = !b.isOtaSynced ? b.guestPhone.replace(/[^\d+]/g, '') : '';
                    const waLink = cleanPhone
                      ? `https://api.whatsapp.com/send?phone=${encodeURIComponent(cleanPhone)}&text=${encodeURIComponent(
                          `Hello ${b.guestName}, regarding your reservation ${b.reference} at ${settings.name} (${b.checkIn} to ${b.checkOut}):`
                        )}`
                      : null;

                    return (
                      <tr key={b.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-bold text-coastal-gold">{b.reference}</div>
                          <span className={`inline-block mt-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${srcMeta.cls}`}>
                            {srcMeta.label}
                          </span>
                        </td>

                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-white">{b.guestName}</div>
                          <div className="text-xs text-sand-light/65">{b.guestPhone}</div>
                          {b.guestEmail && (
                            <div className="text-[11px] text-sand-light/50">{b.guestEmail}</div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-white">{b.packageName}</span>
                            <span className="rounded-full bg-coastal-gold/15 border border-coastal-gold/30 px-2 py-0.5 text-[10px] font-bold text-coastal-gold">
                              {formatUnitsBadge(b.assignedUnits)}
                            </span>
                          </div>
                          <div className="text-xs text-sand-light/75 mt-0.5">
                            {formatDisplayDate(b.checkIn)} &rarr; {formatDisplayDate(b.checkOut)}
                          </div>
                          <div className="text-[11px] text-sand-light/55">
                            {b.nights} night(s)
                            {!b.isOtaSynced ? ` • ${b.adults}A${b.children > 0 ? ` + ${b.children}C` : ''}` : ' • Auto-Synced'}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-semibold text-coastal-gold">
                            {b.isOtaSynced
                              ? 'OTA Managed'
                              : b.totalAmount !== null
                              ? `${b.currency} ${b.totalAmount.toLocaleString()}`
                              : 'Quote'}
                          </div>
                          <div className="text-[11px] text-sand-light/65 capitalize">
                            {b.isOtaSynced
                              ? b.source === 'airbnb'
                                ? 'Airbnb Payout'
                                : 'Booking.com Payout'
                              : `${b.paymentStatus}${b.advancePaid > 0 ? ` (Adv: ${b.advancePaid.toLocaleString()})` : ''}`}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          {b.isOtaSynced ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                              <RefreshCw size={11} />
                              Synced • Locked
                            </span>
                          ) : (
                            <select
                              disabled={isPending}
                              value={b.status}
                              onChange={(e) => handleQuickStatus(b, e.target.value as BookingStatus)}
                              className={`rounded-full border px-3 py-1 text-[11px] font-bold uppercase tracking-wider bg-ocean-deep focus:outline-none cursor-pointer ${statusPill(
                                b.status
                              )}`}
                            >
                              <option value="pending">Pending</option>
                              <option value="confirmed">Confirmed</option>
                              <option value="checked_in">Checked In</option>
                              <option value="checked_out">Checked Out</option>
                              <option value="cancelled">Cancelled (Release Dates)</option>
                            </select>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          {b.isOtaSynced ? (
                            <div className="inline-flex items-center gap-1.5">
                              {b.externalUrl && (
                                <a
                                  href={b.externalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Open on OTA"
                                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-sand-light hover:border-coastal-gold hover:text-coastal-gold"
                                >
                                  Open <ExternalLink size={12} />
                                </a>
                              )}
                              <Link
                                href="/admin/calendar"
                                className="inline-flex items-center gap-1 rounded-lg border border-coastal-gold/30 bg-coastal-gold/10 px-2.5 py-1.5 text-xs font-semibold text-coastal-gold hover:bg-terracotta hover:text-white"
                              >
                                Sync
                              </Link>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {waLink && (
                                <a
                                  href={waLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Message Guest on WhatsApp"
                                  className="grid h-8 w-8 place-items-center rounded-lg border border-emerald-400/25 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20"
                                >
                                  <MessageCircle size={14} />
                                </a>
                              )}
                              <button
                                type="button"
                                title="Edit / Reschedule"
                                onClick={() => setEditingBooking(b)}
                                className="grid h-8 w-8 place-items-center rounded-lg border border-white/15 bg-white/5 text-sand-light hover:border-coastal-gold hover:text-coastal-gold cursor-pointer"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                title="Delete Booking"
                                disabled={isPending}
                                onClick={() => handleDelete(b)}
                                className="grid h-8 w-8 place-items-center rounded-lg border border-rose-400/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Manual Booking Creation Modal */}
      {showNewModal && (
        <BookingFormModal
          mode="create"
          packages={packages}
          seasonalRates={seasonalRates}
          unitLocks={unitLocks}
          currency={settings.currency}
          todayISO={todayISO}
          onClose={() => setShowNewModal(false)}
          onSaved={(msg) => {
            setShowNewModal(false);
            showToast('ok', msg);
            router.refresh();
          }}
        />
      )}

      {/* Edit / Reschedule Modal */}
      {editingBooking && (
        <BookingFormModal
          mode="edit"
          booking={editingBooking}
          packages={packages}
          seasonalRates={seasonalRates}
          unitLocks={unitLocks}
          currency={settings.currency}
          todayISO={todayISO}
          onClose={() => setEditingBooking(null)}
          onSaved={(msg) => {
            setEditingBooking(null);
            showToast('ok', msg);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

interface BookingFormModalProps {
  mode: 'create' | 'edit';
  booking?: BookingDoc;
  packages: VillaPackageDoc[];
  seasonalRates: SeasonalRateDoc[];
  unitLocks: UnitLocksMap;
  currency: string;
  todayISO: string;
  onClose: () => void;
  onSaved: (msg: string) => void;
}

function BookingFormModal({
  mode,
  booking,
  packages,
  seasonalRates,
  unitLocks,
  currency,
  todayISO,
  onClose,
  onSaved,
}: BookingFormModalProps) {
  const [packageSlug, setPackageSlug] = useState(
    booking?.packageSlug || packages[0]?.slug || 'entire-twin-villa'
  );
  const [preferredUnit, setPreferredUnit] = useState<VillaUnitKey | 'auto'>(
    booking && booking.assignedUnits.length === 1 ? booking.assignedUnits[0] : 'auto'
  );
  const [checkIn, setCheckIn] = useState(booking?.checkIn || addDaysISO(todayISO, 1));
  const [checkOut, setCheckOut] = useState(booking?.checkOut || addDaysISO(todayISO, 3));
  const [adults, setAdults] = useState(booking?.adults ?? 2);
  const [children, setChildren] = useState(booking?.children ?? 0);
  const [guestName, setGuestName] = useState(booking?.guestName || '');
  const [guestPhone, setGuestPhone] = useState(booking?.guestPhone || '');
  const [guestEmail, setGuestEmail] = useState(booking?.guestEmail || '');
  const [guestCountry, setGuestCountry] = useState(booking?.guestCountry || '');
  const [arrivalTime, setArrivalTime] = useState(booking?.arrivalTime || '2:00 PM - 4:00 PM');
  const [specialRequests, setSpecialRequests] = useState(booking?.specialRequests || '');
  const [adminNotes, setAdminNotes] = useState(booking?.adminNotes || '');
  const [source, setSource] = useState<BookingSource>(booking?.source || 'manual');
  const [status, setStatus] = useState<BookingStatus>(booking?.status || 'confirmed');
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(booking?.paymentStatus || 'unpaid');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(booking?.paymentMethod || 'cash');
  const [discount, setDiscount] = useState(booking?.discount ?? 0);
  const [advancePaid, setAdvancePaid] = useState(booking?.advancePaid ?? 0);
  const [customTotal, setCustomTotal] = useState<string>(
    booking?.totalAmount !== null && booking?.totalAmount !== undefined
      ? String(booking.totalAmount)
      : ''
  );
  const [useCustomTotal, setUseCustomTotal] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedPkg = packages.find((p) => p.slug === packageSlug) ?? packages[0];
  const activeMode = selectedPkg?.inventoryMode ?? 'entire_villa';

  const effectiveUnitLockSets: UnitLockSets = useMemo(() => {
    const a = new Set(unitLocks.wing_a);
    const b = new Set(unitLocks.wing_b);
    // Exclude this booking's own currently locked nights when editing
    if (booking && booking.status !== 'cancelled') {
      for (const u of booking.assignedUnits) {
        for (const d of booking.lockedDates) {
          if (u === 'wing_a') a.delete(d);
          if (u === 'wing_b') b.delete(d);
        }
      }
    }
    return { wing_a: a, wing_b: b };
  }, [unitLocks, booking]);

  const hasConflict = useMemo(() => {
    if (status === 'cancelled') return false;
    return !isRangeAvailableForMode(
      checkIn,
      checkOut,
      effectiveUnitLockSets,
      activeMode,
      activeMode === 'single_wing' ? preferredUnit : 'auto'
    );
  }, [status, checkIn, checkOut, effectiveUnitLockSets, activeMode, preferredUnit]);

  const calc = useMemo(
    () =>
      calculateStayPricing(
        checkIn,
        checkOut,
        selectedPkg?.rate ?? null,
        packageSlug,
        seasonalRates,
        discount
      ),
    [checkIn, checkOut, selectedPkg, packageSlug, seasonalRates, discount]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (hasConflict) {
      setError(
        activeMode === 'entire_villa'
          ? 'Full villa is not completely free across those dates (one or both rooms are occupied).'
          : 'No matching room is free across all selected dates. Overbooking is not allowed.'
      );
      return;
    }

    const parsedCustom =
      useCustomTotal && customTotal.trim() !== '' ? Number(customTotal) : undefined;

    startTransition(async () => {
      if (mode === 'create') {
        const res = await createManualBookingAction({
          packageSlug,
          checkIn,
          checkOut,
          adults,
          children,
          guestName,
          guestPhone,
          guestEmail,
          guestCountry,
          arrivalTime,
          specialRequests,
          adminNotes,
          source,
          status,
          paymentStatus,
          paymentMethod,
          discount,
          advancePaid,
          customTotalAmount: parsedCustom,
          preferredUnit: activeMode === 'single_wing' ? preferredUnit : 'auto',
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onSaved(
          `Manual booking ${res.data.reference} (${formatUnitsBadge(res.data.assignedUnits)}) created and locked!`
        );
      } else if (booking) {
        const res = await updateBookingAction({
          bookingId: booking.id,
          packageSlug,
          checkIn,
          checkOut,
          adults,
          children,
          guestName,
          guestPhone,
          guestEmail,
          guestCountry,
          arrivalTime,
          specialRequests,
          adminNotes,
          source,
          status,
          paymentStatus,
          paymentMethod,
          discount,
          advancePaid,
          customTotalAmount: parsedCustom,
          preferredUnit: activeMode === 'single_wing' ? preferredUnit : 'auto',
        });
        if (!res.ok) {
          setError(res.error);
          return;
        }
        onSaved(
          `Booking ${res.data.reference} (${formatUnitsBadge(res.data.assignedUnits)}) updated cleanly.`
        );
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl border border-white/15 bg-ocean-card p-6 sm:p-7 shadow-2xl my-8 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-coastal-gold">
              {mode === 'create' ? 'Zero-Conflict Entry' : `Editing ${booking?.reference}`}
            </span>
            <h2 className="font-serif text-2xl font-semibold text-white">
              {mode === 'create' ? 'Add Manual Booking' : 'Edit / Reschedule Reservation'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-terracotta cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-400/40 bg-rose-500/15 p-3.5 text-sm text-rose-100">
            <AlertTriangle size={17} className="shrink-0 mt-0.5 text-rose-300" />
            <span>{error}</span>
          </div>
        )}

        {hasConflict && !error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-500/15 p-3.5 text-xs text-amber-100">
            <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-300" />
            <span>
              {activeMode === 'entire_villa'
                ? 'Conflict: Full villa is not fully free on these dates (one or both rooms are already occupied).'
                : 'Conflict: No continuous room is free on these dates for the chosen room selection.'}
            </span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Villa Package *
              </label>
              <select
                value={packageSlug}
                onChange={(e) => setPackageSlug(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              >
                {packages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.name} ({p.rateLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Booking Source
              </label>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value as BookingSource)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              >
                <option value="manual">Manual / Walk-in / Phone</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="booking_com">Booking.com</option>
                <option value="airbnb">Airbnb</option>
                <option value="website">Website</option>
                <option value="other">Other</option>
              </select>
            </div>

            {activeMode === 'single_wing' && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                  Room Assignment (2 Twin Wings)
                </label>
                <select
                  value={preferredUnit}
                  onChange={(e) => setPreferredUnit(e.target.value as VillaUnitKey | 'auto')}
                  className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
                >
                  <option value="auto">Auto-assign Available Room (Room 1 or Room 2)</option>
                  <option value="wing_a">Room 1 (Wing A)</option>
                  <option value="wing_b">Room 2 (Wing B)</option>
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Check-in Date *
              </label>
              <input
                type="date"
                required
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  if (e.target.value >= checkOut) {
                    setCheckOut(addDaysISO(e.target.value, 1));
                  }
                }}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Check-out Date *
              </label>
              <input
                type="date"
                required
                value={checkOut}
                min={addDaysISO(checkIn, 1)}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Guest Name *
              </label>
              <input
                type="text"
                required
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Full Name"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Guest Phone / WhatsApp *
              </label>
              <input
                type="tel"
                required
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="+94 71 ..."
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Guest Email
              </label>
              <input
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Country
              </label>
              <input
                type="text"
                value={guestCountry}
                onChange={(e) => setGuestCountry(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                  Adults
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={adults}
                  onChange={(e) => setAdults(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                  Children
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={children}
                  onChange={(e) => setChildren(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Booking Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as BookingStatus)}
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
              >
                <option value="confirmed">Confirmed (Locks Dates)</option>
                <option value="pending">Pending (Locks Dates)</option>
                <option value="checked_in">Checked In</option>
                <option value="checked_out">Checked Out</option>
                <option value="cancelled">Cancelled (Releases Dates)</option>
              </select>
            </div>
          </div>

          {/* Pricing & Payment Box */}
          <div className="rounded-2xl border border-terracotta/30 bg-ocean-deep/75 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-sand-light/75">
                Auto-Calculated ({calc.nights} night{calc.nights === 1 ? '' : 's'}):
              </span>
              <strong className="font-serif text-lg text-coastal-gold">
                {calc.totalAmount !== null
                  ? `${currency} ${calc.totalAmount.toLocaleString()}`
                  : 'Custom Quote'}
              </strong>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-sand-light/65 mb-1">
                  Discount ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-ocean-card px-3 py-2 text-sm text-white focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-sand-light/65 mb-1">
                  Advance Paid ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/15 bg-ocean-card px-3 py-2 text-sm text-white focus:border-terracotta focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-sand-light/65 mb-1">
                  Payment Status
                </label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
                  className="w-full rounded-xl border border-white/15 bg-ocean-card px-3 py-2 text-sm text-white focus:border-terracotta focus:outline-none"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="partial">Partial / Advance</option>
                  <option value="paid">Paid in Full</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-[11px] uppercase tracking-wider text-sand-light/65 mb-1">
                  Payment Method
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full rounded-xl border border-white/15 bg-ocean-card px-3 py-2 text-sm text-white focus:border-terracotta focus:outline-none"
                >
                  <option value="cash">Cash</option>
                  <option value="card">Card (Visa / Mastercard)</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="online">Online / OTA</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label className="inline-flex items-center gap-2 text-xs text-sand-light/80 mb-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomTotal}
                    onChange={(e) => setUseCustomTotal(e.target.checked)}
                    className="accent-terracotta"
                  />
                  Override Total Amount ({currency})
                </label>
                <input
                  type="number"
                  min={0}
                  disabled={!useCustomTotal}
                  value={customTotal}
                  onChange={(e) => setCustomTotal(e.target.value)}
                  placeholder="Custom agreed price"
                  className="w-full rounded-xl border border-white/15 bg-ocean-card px-3 py-2 text-sm text-white disabled:opacity-40 focus:border-terracotta focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Arrival Time / Guest Requests
              </label>
              <input
                type="text"
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
                placeholder="Arrival window"
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2 text-sm text-white mb-2 focus:border-terracotta focus:outline-none"
              />
              <textarea
                rows={2}
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                placeholder="Guest special requests..."
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
                Internal Admin Notes
              </label>
              <textarea
                rows={4}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Internal host notes, OTA booking ID, airport transfer driver..."
                className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2 text-sm text-white focus:border-terracotta focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-sand-light hover:text-white cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || hasConflict}
              className="rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-terracotta/25 disabled:opacity-50 cursor-pointer"
            >
              {isPending
                ? 'Saving Atomically...'
                : mode === 'create'
                ? 'Create & Lock Dates'
                : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

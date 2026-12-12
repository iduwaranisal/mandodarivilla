'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Link2,
  RefreshCw,
  Save,
} from 'lucide-react';
import {
  saveChannelSyncAction,
  triggerChannelSyncAction,
} from '@/actions/channel-sync';
import type { ChannelSyncConfig } from '@/types/villa';

interface ChannelSyncPanelProps {
  initialConfig: ChannelSyncConfig;
}

function formatSyncTime(iso?: string): string {
  if (!iso) return 'Not synced yet';
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function ChannelSyncPanel({ initialConfig }: ChannelSyncPanelProps) {
  const router = useRouter();
  const [bookingComIcalUrl, setBookingComIcalUrl] = useState(initialConfig.bookingComIcalUrl);
  const [bookingComEnabled, setBookingComEnabled] = useState(initialConfig.bookingComEnabled);
  const [airbnbIcalUrl, setAirbnbIcalUrl] = useState(initialConfig.airbnbIcalUrl);
  const [airbnbEnabled, setAirbnbEnabled] = useState(initialConfig.airbnbEnabled);
  const [intervalMin, setIntervalMin] = useState(initialConfig.autoSyncIntervalMinutes);

  const [status, setStatus] = useState(initialConfig.status);
  const [lastSyncAt, setLastSyncAt] = useState(initialConfig.lastSyncAt);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [copiedField, setCopiedField] = useState<'export' | 'cron' | null>(null);
  const [isPending, startTransition] = useTransition();

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com';
  const exportUrl = `${origin}/api/ical/export?token=${initialConfig.exportToken}`;
  const cronSyncUrl = `${origin}/api/ical/sync?token=${initialConfig.exportToken}`;

  const copyToClipboard = async (text: string, field: 'export' | 'cron') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2500);
    } catch {
      // Fallback ignored
    }
  };

  const handleSaveAndSync = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    startTransition(async () => {
      const res = await saveChannelSyncAction({
        bookingComIcalUrl,
        bookingComEnabled,
        airbnbIcalUrl,
        airbnbEnabled,
        autoSyncIntervalMinutes: intervalMin,
      });
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setStatus({
        booking_com: res.syncResult.booking_com,
        airbnb: res.syncResult.airbnb,
      });
      setLastSyncAt(res.syncResult.syncedAt);
      const bCount = res.syncResult.booking_com.eventsFound;
      const aCount = res.syncResult.airbnb.eventsFound;
      setFeedback({
        type: res.syncResult.ok ? 'ok' : 'err',
        text: res.syncResult.ok
          ? `Saved & synced live! Booking.com: ${bCount} reservation(s) • Airbnb: ${aCount} reservation(s) auto-blocked across Entire Villa.`
          : 'Saved, but one feed returned an error. Check feed status below.',
      });
      router.refresh();
    });
  };

  const handleSyncNow = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await triggerChannelSyncAction();
      if (!res.ok) {
        setFeedback({ type: 'err', text: res.error });
        return;
      }
      setStatus({
        booking_com: res.syncResult.booking_com,
        airbnb: res.syncResult.airbnb,
      });
      setLastSyncAt(res.syncResult.syncedAt);
      setFeedback({
        type: res.syncResult.ok ? 'ok' : 'err',
        text: res.syncResult.ok
          ? `Sync complete! Booking.com: ${res.syncResult.booking_com.eventsFound} event(s) (${res.syncResult.booking_com.nightsBlocked} nights) • Airbnb: ${res.syncResult.airbnb.eventsFound} event(s) (${res.syncResult.airbnb.nightsBlocked} nights).`
          : 'Sync completed with an error on one channel — inspect status details below.',
      });
      router.refresh();
    });
  };

  const allConflicts = [
    ...status.booking_com.conflicts.map((c) => `Booking.com: ${c}`),
    ...status.airbnb.conflicts.map((c) => `Airbnb: ${c}`),
  ];

  return (
    <section className="rounded-3xl border border-coastal-gold/30 bg-gradient-to-b from-ocean-card/95 to-ocean-slate/90 p-5 sm:p-6 flex flex-col gap-5 shadow-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-coastal-gold">
            <Link2 size={14} />
            2-Way Channel Manager (Entire Villa Sync)
          </div>
          <h2 className="font-serif text-2xl font-semibold text-white mt-0.5">
            Booking.com &amp; Airbnb iCal Auto-Sync
          </h2>
          <p className="text-xs text-sand-light/70 mt-0.5">
            Dates booked on Booking.com or Airbnb automatically lock the Entire Villa (both rooms) on your website. Last sync:{' '}
            <strong className="text-sand-light">{formatSyncTime(lastSyncAt)}</strong>
          </p>
        </div>

        <button
          type="button"
          disabled={isPending}
          onClick={handleSyncNow}
          className="inline-flex items-center justify-center gap-2 rounded-full border border-coastal-gold/45 bg-coastal-gold/15 px-5 py-2.5 text-xs sm:text-sm font-bold text-coastal-gold hover:bg-terracotta hover:text-white hover:border-terracotta transition-colors disabled:opacity-50 cursor-pointer shrink-0"
        >
          <RefreshCw size={15} className={isPending ? 'animate-spin' : ''} />
          {isPending ? 'Syncing Feeds...' : 'Sync Now'}
        </button>
      </div>

      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs sm:text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-400/35 bg-emerald-500/15 text-emerald-100'
              : 'border-rose-400/40 bg-rose-500/15 text-rose-100'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 size={17} className="shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle size={17} className="shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {allConflicts.length > 0 && (
        <div className="rounded-2xl border border-amber-400/45 bg-amber-500/15 p-4 text-xs text-amber-100">
          <div className="flex items-center gap-2 font-bold text-amber-200 mb-1">
            <AlertTriangle size={15} />
            Attention: OTA Calendar Overlap Detected With Existing Website Booking
          </div>
          <ul className="list-disc pl-5 space-y-0.5">
            {allConflicts.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Inbound Feeds Form */}
      <form onSubmit={handleSaveAndSync} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Booking.com Feed Card */}
        <div className="rounded-2xl border border-sky-400/25 bg-ocean-deep/75 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-sm font-bold text-sky-300">Booking.com iCal Export URL</span>
              <span className="block text-[11px] text-sand-light/60">
                Locks Entire Villa (Room 1 + Room 2)
              </span>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-sand-light cursor-pointer">
              <input
                type="checkbox"
                checked={bookingComEnabled}
                onChange={(e) => setBookingComEnabled(e.target.checked)}
                className="accent-terracotta h-4 w-4"
              />
              Active
            </label>
          </div>

          <input
            type="url"
            value={bookingComIcalUrl}
            onChange={(e) => setBookingComIcalUrl(e.target.value)}
            placeholder="https://ical.booking.com/v1/export?t=..."
            className="w-full rounded-xl border border-white/15 bg-ocean-card px-3.5 py-2.5 text-xs text-white focus:border-sky-400 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {status.booking_com.lastError ? (
              <span className="text-rose-300">Error: {status.booking_com.lastError}</span>
            ) : (
              <span className="text-emerald-300">
                ● {status.booking_com.eventsFound} active event(s) &bull; {status.booking_com.nightsBlocked} night(s) blocked
              </span>
            )}
            <span className="text-sand-light/50">
              {formatSyncTime(status.booking_com.lastSuccessAt)}
            </span>
          </div>
        </div>

        {/* Airbnb Feed Card */}
        <div className="rounded-2xl border border-rose-400/25 bg-ocean-deep/75 p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-sm font-bold text-rose-300">Airbnb iCal Export URL</span>
              <span className="block text-[11px] text-sand-light/60">
                Locks Entire Villa (Room 1 + Room 2)
              </span>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-sand-light cursor-pointer">
              <input
                type="checkbox"
                checked={airbnbEnabled}
                onChange={(e) => setAirbnbEnabled(e.target.checked)}
                className="accent-terracotta h-4 w-4"
              />
              Active
            </label>
          </div>

          <input
            type="url"
            value={airbnbIcalUrl}
            onChange={(e) => setAirbnbIcalUrl(e.target.value)}
            placeholder="https://www.airbnb.com/calendar/ical/..."
            className="w-full rounded-xl border border-white/15 bg-ocean-card px-3.5 py-2.5 text-xs text-white focus:border-rose-400 focus:outline-none"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            {status.airbnb.lastError ? (
              <span className="text-rose-300">Error: {status.airbnb.lastError}</span>
            ) : (
              <span className="text-emerald-300">
                ● {status.airbnb.eventsFound} active event(s) &bull; {status.airbnb.nightsBlocked} night(s) blocked
              </span>
            )}
            <span className="text-sand-light/50">
              {formatSyncTime(status.airbnb.lastSuccessAt)}
            </span>
          </div>
        </div>

        {/* Auto-Sync Interval + Save Button */}
        <div className="lg:col-span-2 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-3">
          <div className="flex items-center gap-3 text-xs">
            <label className="font-semibold uppercase tracking-wider text-sand-light/70">
              Auto-Sync Interval:
            </label>
            <select
              value={intervalMin}
              onChange={(e) => setIntervalMin(Number(e.target.value))}
              className="rounded-xl border border-white/15 bg-ocean-deep px-3 py-1.5 text-xs text-white focus:border-terracotta focus:outline-none"
            >
              <option value={5}>Every 5 minutes</option>
              <option value={10}>Every 10 minutes (Recommended)</option>
              <option value={15}>Every 15 minutes</option>
              <option value={30}>Every 30 minutes</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-6 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg disabled:opacity-50 cursor-pointer"
          >
            <Save size={15} />
            {isPending ? 'Saving & Syncing...' : 'Save Links & Sync Now'}
          </button>
        </div>
      </form>

      {/* Outbound 2-Way Export Box */}
      <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/8 p-4 flex flex-col gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            2-Way Sync: Export Your Website Calendar → Booking.com &amp; Airbnb
          </span>
          <p className="text-xs text-sand-light/75 mt-0.5">
            Copy this link and paste it into <strong>Booking.com → Calendar Sync → Import Calendar</strong> and{' '}
            <strong>Airbnb → Availability → Connect Calendars → Import</strong> so direct website bookings also block dates on both OTAs automatically!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={exportUrl}
            className="flex-1 rounded-xl border border-white/15 bg-ocean-deep/90 px-3.5 py-2 text-xs font-mono text-emerald-200 select-all"
          />
          <button
            type="button"
            onClick={() => copyToClipboard(exportUrl, 'export')}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30 cursor-pointer shrink-0"
          >
            {copiedField === 'export' ? <Check size={14} /> : <Copy size={14} />}
            {copiedField === 'export' ? 'Copied!' : 'Copy Export URL'}
          </button>
        </div>

        <details className="text-[11px] text-sand-light/60">
          <summary className="cursor-pointer hover:text-coastal-gold font-semibold">
            Optional External Cron Webhook URL (for background sync even with zero site traffic)
          </summary>
          <div className="mt-2 flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              readOnly
              value={cronSyncUrl}
              className="flex-1 rounded-lg border border-white/10 bg-ocean-deep px-3 py-1.5 text-[11px] font-mono text-sand-light/80 select-all"
            />
            <button
              type="button"
              onClick={() => copyToClipboard(cronSyncUrl, 'cron')}
              className="inline-flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
            >
              {copiedField === 'cron' ? <Check size={12} /> : <Copy size={12} />}
              {copiedField === 'cron' ? 'Copied' : 'Copy Cron URL'}
            </button>
          </div>
        </details>
      </div>
    </section>
  );
}

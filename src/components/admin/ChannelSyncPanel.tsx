'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Check, CheckCircle2, Copy, Link2, Save } from 'lucide-react';
import { saveChannelSyncAction } from '@/actions/channel-sync';
import type { ChannelSyncConfig } from '@/types/villa';

interface ChannelSyncPanelProps {
  initialConfig: ChannelSyncConfig;
}

export default function ChannelSyncPanel({ initialConfig }: ChannelSyncPanelProps) {
  const router = useRouter();
  const [bookingComIcalUrl, setBookingComIcalUrl] = useState(initialConfig.bookingComIcalUrl);
  const [airbnbIcalUrl, setAirbnbIcalUrl] = useState(initialConfig.airbnbIcalUrl);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://www.mandodaritwinvilla.com';
  const exportUrl = `${origin}/api/ical/export?token=${initialConfig.exportToken}`;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    setErrorMsg(null);
    startTransition(async () => {
      const res = await saveChannelSyncAction({
        bookingComIcalUrl,
        bookingComEnabled: Boolean(bookingComIcalUrl.trim()),
        airbnbIcalUrl,
        airbnbEnabled: Boolean(airbnbIcalUrl.trim()),
        autoSyncIntervalMinutes: initialConfig.autoSyncIntervalMinutes || 180,
      });
      if (!res.ok) {
        setErrorMsg(res.error);
        return;
      }
      setSavedMsg('Calendar links saved and synced.');
      setTimeout(() => setSavedMsg(null), 4000);
      router.refresh();
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-ocean-card/85 p-6 flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Link2 size={18} className="text-coastal-gold" />
        <h2 className="font-serif text-2xl font-semibold text-white">
          Booking.com &amp; Airbnb Calendar Links
        </h2>
      </div>

      {savedMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2.5 text-xs text-emerald-100">
          <CheckCircle2 size={15} />
          <span>{savedMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-100">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
            Booking.com iCal Link
          </label>
          <input
            type="url"
            value={bookingComIcalUrl}
            onChange={(e) => setBookingComIcalUrl(e.target.value)}
            placeholder="https://ical.booking.com/v1/export?t=..."
            className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1">
            Airbnb iCal Link
          </label>
          <input
            type="url"
            value={airbnbIcalUrl}
            onChange={(e) => setAirbnbIcalUrl(e.target.value)}
            placeholder="https://www.airbnb.com/calendar/ical/..."
            className="w-full rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2.5 text-sm text-white focus:border-terracotta focus:outline-none"
          />
        </div>

        <div className="md:col-span-2 flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-5 py-2.5 text-xs sm:text-sm font-bold text-white shadow-lg disabled:opacity-50 cursor-pointer"
          >
            <Save size={14} />
            {isPending ? 'Saving...' : 'Save Calendar Links'}
          </button>
        </div>
      </form>

      <div className="border-t border-white/10 pt-4">
        <label className="block text-xs font-semibold uppercase tracking-wider text-sand-light/70 mb-1.5">
          Website Export Link (Paste into Booking.com &amp; Airbnb)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            readOnly
            value={exportUrl}
            className="flex-1 rounded-xl border border-white/15 bg-ocean-deep px-3.5 py-2 text-xs font-mono text-emerald-200 select-all"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:border-coastal-gold hover:text-coastal-gold cursor-pointer shrink-0"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy Link'}
          </button>
        </div>
      </div>
    </section>
  );
}

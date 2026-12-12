import Link from 'next/link';
import {
  ArrowRight,
  CalendarCheck,
  CalendarPlus,
  Clock,
  DollarSign,
  Lock,
  Percent,
  ShieldCheck,
} from 'lucide-react';
import { getAdminDashboardData } from '@/lib/data';
import { formatDisplayDate } from '@/lib/dates';

export const dynamic = 'force-dynamic';

function sourceBadge(source: string, isOtaSynced?: boolean) {
  switch (source) {
    case 'website':
      return { label: 'Website Direct', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35' };
    case 'booking_com':
      return { label: isOtaSynced ? 'Booking.com • iCal' : 'Booking.com', cls: 'bg-sky-500/20 text-sky-200 border-sky-400/40' };
    case 'airbnb':
      return { label: isOtaSynced ? 'Airbnb • iCal' : 'Airbnb', cls: 'bg-rose-500/20 text-rose-200 border-rose-400/40' };
    case 'whatsapp':
      return { label: 'WhatsApp', cls: 'bg-green-500/15 text-green-300 border-green-400/35' };
    case 'manual':
      return { label: 'Manual', cls: 'bg-amber-500/15 text-amber-200 border-amber-400/35' };
    default:
      return { label: source.replace('_', ' '), cls: 'bg-white/10 text-sand-light/75 border-white/15' };
  }
}

function statusBadgeClass(status: string) {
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

export default async function AdminDashboardPage() {
  const { stats, recentBookings, upcomingBookings, upcomingBlocks, settings } =
    await getAdminDashboardData();

  const kpis = [
    {
      label: 'Active Bookings',
      value: String(stats.activeBookings),
      sub: `${stats.pendingBookings} pending • ${stats.confirmedBookings} confirmed`,
      icon: CalendarCheck,
      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/25',
    },
    {
      label: '30-Day Occupancy',
      value: `${stats.occupancyNext30Days}%`,
      sub: `${stats.bookedNightsNext30Days} booked • ${stats.blockedNightsNext30Days} blocked nights`,
      icon: Percent,
      accent: 'text-coastal-gold bg-terracotta/15 border-terracotta/30',
    },
    {
      label: 'Total Booking Value',
      value: `${settings.currency} ${stats.totalRevenue.toLocaleString()}`,
      sub: `Collected: ${settings.currency} ${stats.collectedAmount.toLocaleString()}`,
      icon: DollarSign,
      accent: 'text-sky-300 bg-sky-500/15 border-sky-400/25',
    },
    {
      label: 'Balance Receivable',
      value: `${settings.currency} ${stats.pendingBalance.toLocaleString()}`,
      sub: `${stats.upcomingCheckIns} upcoming arrival(s)`,
      icon: Clock,
      accent: 'text-amber-300 bg-amber-500/15 border-amber-400/25',
    },
  ];

  return (
    <div className="flex flex-col gap-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-coastal-gold mb-1">
            <ShieldCheck size={14} />
            Zero-Conflict Villa Operations
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
            Dashboard Overview
          </h1>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/bookings?new=1"
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-br from-terracotta to-terracotta-dark px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-terracotta/25 hover:-translate-y-0.5 transition-all"
          >
            <CalendarPlus size={16} />
            Add Manual Booking
          </Link>
          <Link
            href="/admin/calendar"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:border-coastal-gold hover:text-coastal-gold transition-colors"
          >
            <Lock size={15} />
            Block Dates
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-2xl border border-white/10 bg-ocean-card/85 p-5 shadow-lg"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-sand-light/65">
                  {kpi.label}
                </span>
                <div className={`grid h-9 w-9 place-items-center rounded-xl border ${kpi.accent}`}>
                  <Icon size={17} />
                </div>
              </div>
              <div className="font-serif text-2xl sm:text-3xl font-bold text-white mb-1">
                {kpi.value}
              </div>
              <div className="text-xs text-sand-light/65">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Two-Column Operational Panels */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Upcoming Stays */}
        <section className="xl:col-span-7 rounded-3xl border border-white/10 bg-ocean-card/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="font-serif text-xl font-semibold text-white">Upcoming &amp; Current Stays</h2>
            <Link
              href="/admin/bookings"
              className="inline-flex items-center gap-1 text-xs font-semibold text-coastal-gold hover:text-terracotta"
            >
              Manage All <ArrowRight size={13} />
            </Link>
          </div>

          {upcomingBookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-sand-light/60">
              No upcoming bookings yet. Add a manual reservation or share your booking page.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {upcomingBookings.map((b) => (
                <div
                  key={b.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-white/10 bg-ocean-deep/70 p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-bold text-coastal-gold">
                        {b.reference}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusBadgeClass(
                          b.status
                        )}`}
                      >
                        {b.status.replace('_', ' ')}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${sourceBadge(b.source, b.isOtaSynced).cls}`}>
                        {sourceBadge(b.source, b.isOtaSynced).label}
                      </span>
                    </div>
                    <div className="font-semibold text-white text-sm truncate">
                      {b.guestName} &bull; <span className="text-sand-light/75 font-normal">{b.packageName}</span>
                    </div>
                    <div className="text-xs text-sand-light/65 mt-0.5">
                      {formatDisplayDate(b.checkIn)} &rarr; {formatDisplayDate(b.checkOut)} ({b.nights}n, {b.adults}A
                      {b.children > 0 ? `+${b.children}C` : ''})
                    </div>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <div className="font-semibold text-coastal-gold text-sm">
                      {b.totalAmount !== null
                        ? `${b.currency} ${b.totalAmount.toLocaleString()}`
                        : 'Direct Quote'}
                    </div>
                    <div className="text-[11px] text-sand-light/60 capitalize">
                      Payment: {b.paymentStatus}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Bookings + Active Blocks */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          <section className="rounded-3xl border border-white/10 bg-ocean-card/80 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-serif text-xl font-semibold text-white">Active Date Blocks</h2>
              <Link
                href="/admin/calendar"
                className="inline-flex items-center gap-1 text-xs font-semibold text-coastal-gold hover:text-terracotta"
              >
                Open Calendar <ArrowRight size={13} />
              </Link>
            </div>

            {upcomingBlocks.length === 0 ? (
              <p className="text-xs text-sand-light/60 rounded-xl border border-dashed border-white/10 p-4 text-center">
                No manual date blocks active.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {upcomingBlocks.map((bl) => (
                  <div
                    key={bl.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-rose-400/20 bg-rose-500/10 px-4 py-3 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-white">{bl.reason}</div>
                      <div className="text-rose-200/80">
                        {formatDisplayDate(bl.startDate)} &rarr; {formatDisplayDate(bl.endDate)} ({bl.nights}n)
                      </div>
                    </div>
                    <span className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-rose-200">
                      {bl.blockType.replace('_', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-3xl border border-white/10 bg-ocean-card/80 p-5 sm:p-6">
            <h2 className="font-serif text-xl font-semibold text-white mb-4">Quick Management</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs font-semibold">
              <Link
                href="/admin/packages"
                className="rounded-xl border border-white/10 bg-ocean-deep/70 p-3.5 hover:border-terracotta/50 hover:text-coastal-gold transition-colors"
              >
                Pricing &amp; Seasonal Rates &rarr;
              </Link>
              <Link
                href="/admin/gallery"
                className="rounded-xl border border-white/10 bg-ocean-deep/70 p-3.5 hover:border-terracotta/50 hover:text-coastal-gold transition-colors"
              >
                Upload Gallery Photos &rarr;
              </Link>
              <Link
                href="/admin/content"
                className="rounded-xl border border-white/10 bg-ocean-deep/70 p-3.5 hover:border-terracotta/50 hover:text-coastal-gold transition-colors"
              >
                Edit Hero, Text &amp; FAQs &rarr;
              </Link>
              <Link
                href="/admin/settings"
                className="rounded-xl border border-white/10 bg-ocean-deep/70 p-3.5 hover:border-terracotta/50 hover:text-coastal-gold transition-colors"
              >
                Contact, Logo &amp; Password &rarr;
              </Link>
            </div>
          </section>
        </div>
      </div>

      {/* Recent Activity Table */}
      <section className="rounded-3xl border border-white/10 bg-ocean-card/80 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h2 className="font-serif text-xl font-semibold text-white">Latest Reservations</h2>
          <span className="text-xs text-sand-light/60">{stats.totalBookings} total records</span>
        </div>

        {recentBookings.length === 0 ? (
          <p className="text-sm text-sand-light/60 py-4 text-center">No bookings recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-wider text-sand-light/55">
                  <th className="py-2.5 pr-4">Ref</th>
                  <th className="py-2.5 pr-4">Guest</th>
                  <th className="py-2.5 pr-4">Stay</th>
                  <th className="py-2.5 pr-4">Source</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentBookings.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-mono text-xs text-coastal-gold whitespace-nowrap">
                      {b.reference}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="font-medium text-white">{b.guestName}</div>
                      <div className="text-xs text-sand-light/60">{b.guestPhone}</div>
                    </td>
                    <td className="py-3 pr-4 whitespace-nowrap text-sand-light/80">
                      {b.checkIn} &rarr; {b.checkOut} ({b.nights}n)
                    </td>
                    <td className="py-3 pr-4">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold whitespace-nowrap ${sourceBadge(b.source, b.isOtaSynced).cls}`}>
                        {sourceBadge(b.source, b.isOtaSynced).label}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusBadgeClass(
                          b.status
                        )}`}
                      >
                        {b.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 text-right font-semibold text-white whitespace-nowrap">
                      {b.totalAmount !== null
                        ? `${b.currency} ${b.totalAmount.toLocaleString()}`
                        : 'Quote'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

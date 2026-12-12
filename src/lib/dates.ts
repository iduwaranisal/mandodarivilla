import type { NightPriceBreakdown, SeasonalRateDoc } from '@/types/villa';

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidISODate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function parseISODateUTC(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatISODateUTC(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns today's calendar date in Sri Lanka (Asia/Colombo, UTC+5:30) as YYYY-MM-DD.
 */
export function todaySriLankaISO(): string {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Colombo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const dt = parseISODateUTC(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return formatISODateUTC(dt);
}

export function diffNightsISO(checkIn: string, checkOut: string): number {
  const a = parseISODateUTC(checkIn).getTime();
  const b = parseISODateUTC(checkOut).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

/**
 * Expands [checkIn, checkOut) into the exact list of occupied night dates (YYYY-MM-DD).
 * Example: checkIn='2026-12-20', checkOut='2026-12-23' => ['2026-12-20', '2026-12-21', '2026-12-22']
 * Same-day turnaround is supported because checkout morning does not occupy that night.
 */
export function expandNightDates(checkIn: string, checkOut: string): string[] {
  if (!isValidISODate(checkIn) || !isValidISODate(checkOut)) return [];
  const nights = diffNightsISO(checkIn, checkOut);
  if (nights <= 0 || nights > 365) return [];
  const result: string[] = [];
  for (let i = 0; i < nights; i++) {
    result.push(addDaysISO(checkIn, i));
  }
  return result;
}

export function formatDisplayDate(iso: string): string {
  if (!isValidISODate(iso)) return iso;
  const dt = parseISODateUTC(iso);
  return dt.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(iso: string): string {
  if (!isValidISODate(iso)) return iso;
  const dt = parseISODateUTC(iso);
  return dt.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Calculates per-night pricing taking seasonal rate overrides into account.
 */
export function calculateStayPricing(
  checkIn: string,
  checkOut: string,
  baseRate: number | null,
  packageSlug: string,
  seasonalRates: SeasonalRateDoc[],
  discount = 0
): {
  nights: number;
  breakdown: NightPriceBreakdown[];
  subtotal: number | null;
  totalAmount: number | null;
  effectiveNightlyRate: number | null;
} {
  const dates = expandNightDates(checkIn, checkOut);
  const nights = dates.length;
  if (nights === 0) {
    return {
      nights: 0,
      breakdown: [],
      subtotal: null,
      totalAmount: null,
      effectiveNightlyRate: baseRate,
    };
  }

  const activeRules = seasonalRates.filter(
    (r) => r.active && (r.packageSlug === 'all' || r.packageSlug === packageSlug)
  );

  let allPriced = true;
  let sum = 0;

  const breakdown: NightPriceBreakdown[] = dates.map((date) => {
    // Specific package rule takes priority over 'all' rule
    const specificRule = activeRules.find(
      (r) =>
        r.packageSlug === packageSlug && date >= r.startDate && date <= r.endDate
    );
    const generalRule = activeRules.find(
      (r) => r.packageSlug === 'all' && date >= r.startDate && date <= r.endDate
    );
    const matched = specificRule ?? generalRule;

    if (matched) {
      sum += matched.nightlyRate;
      return { date, rate: matched.nightlyRate, label: matched.label };
    }

    if (baseRate !== null && baseRate >= 0) {
      sum += baseRate;
      return { date, rate: baseRate };
    }

    allPriced = false;
    return { date, rate: null };
  });

  if (!allPriced) {
    return {
      nights,
      breakdown,
      subtotal: null,
      totalAmount: null,
      effectiveNightlyRate: null,
    };
  }

  const cleanDiscount = Math.max(0, Math.min(discount, sum));
  return {
    nights,
    breakdown,
    subtotal: sum,
    totalAmount: Math.max(0, sum - cleanDiscount),
    effectiveNightlyRate: Math.round(sum / nights),
  };
}

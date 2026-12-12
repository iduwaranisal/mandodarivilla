import { addDaysISO, isValidISODate } from '@/lib/dates';

export interface ParsedIcalEvent {
  uid: string;
  startDate: string; // YYYY-MM-DD (inclusive check-in night)
  endDate: string; // YYYY-MM-DD (exclusive check-out morning)
  summary: string;
  description: string;
  status: string;
}

/**
 * Unfolds RFC 5545 folded lines (CRLF + single space or tab) into clean logical lines.
 */
function unfoldIcalLines(raw: string): string[] {
  const normalized = raw.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const unfolded = normalized.replace(/\n[ \t]/g, '');
  return unfolded.split('\n');
}

function unescapeIcalText(val: string): string {
  return val
    .replace(/\\n/gi, ' ')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .trim();
}

function parseIcalDateToISO(rawVal: string): string | null {
  const clean = rawVal.trim();
  // Match YYYYMMDD or YYYYMMDDTHHMMSS(Z)
  const m = clean.match(/^(\d{4})(\d{2})(\d{2})/);
  if (!m) return null;
  const iso = `${m[1]}-${m[2]}-${m[3]}`;
  return isValidISODate(iso) ? iso : null;
}

/**
 * Parses an RFC 5545 .ics calendar payload (Booking.com, Airbnb, Vrbo, Google Calendar)
 * into clean VEVENT check-in / check-out date ranges.
 */
export function parseIcalEvents(icsText: string): ParsedIcalEvent[] {
  const lines = unfoldIcalLines(icsText);
  const events: ParsedIcalEvent[] = [];

  let inEvent = false;
  let uid = '';
  let dtStart: string | null = null;
  let dtEnd: string | null = null;
  let summary = '';
  let description = '';
  let status = '';

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      inEvent = true;
      uid = '';
      dtStart = null;
      dtEnd = null;
      summary = '';
      description = '';
      status = '';
      continue;
    }

    if (trimmed === 'END:VEVENT') {
      if (inEvent && dtStart) {
        const effectiveEnd = dtEnd && dtEnd > dtStart ? dtEnd : addDaysISO(dtStart, 1);
        const upperStatus = status.toUpperCase();
        if (upperStatus !== 'CANCELLED') {
          events.push({
            uid: uid || `${dtStart}_${effectiveEnd}`,
            startDate: dtStart,
            endDate: effectiveEnd,
            summary: summary || 'Reserved',
            description,
            status: upperStatus || 'CONFIRMED',
          });
        }
      }
      inEvent = false;
      continue;
    }

    if (!inEvent) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx <= 0) continue;
    const rawKey = line.slice(0, colonIdx).toUpperCase();
    const rawValue = line.slice(colonIdx + 1);
    const propName = rawKey.split(';')[0];

    if (propName === 'UID') {
      uid = rawValue.trim();
    } else if (propName === 'DTSTART') {
      dtStart = parseIcalDateToISO(rawValue);
    } else if (propName === 'DTEND') {
      dtEnd = parseIcalDateToISO(rawValue);
    } else if (propName === 'SUMMARY') {
      summary = unescapeIcalText(rawValue);
    } else if (propName === 'DESCRIPTION') {
      description = unescapeIcalText(rawValue);
    } else if (propName === 'STATUS') {
      status = rawValue.trim();
    }
  }

  return events;
}

function escapeIcalText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function toIcalDateValue(iso: string): string {
  return iso.replace(/-/g, '');
}

function toIcalUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

export interface ExportIcalEventInput {
  uid: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (exclusive checkout)
  summary: string;
  description?: string;
}

/**
 * Generates an RFC 5545 compliant .ics calendar feed so Booking.com & Airbnb
 * can automatically import and block all direct Mandodari Twin Villa bookings.
 */
export function buildIcalCalendar(
  calendarName: string,
  events: ExportIcalEventInput[]
): string {
  const dtStamp = toIcalUtcTimestamp(new Date());
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mandodari Twin Villa//Channel Sync 1.0//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcalText(calendarName)}`,
  ];

  for (const ev of events) {
    if (!isValidISODate(ev.startDate) || !isValidISODate(ev.endDate) || ev.endDate <= ev.startDate) {
      continue;
    }
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${ev.uid}`);
    lines.push(`DTSTAMP:${dtStamp}`);
    lines.push(`DTSTART;VALUE=DATE:${toIcalDateValue(ev.startDate)}`);
    lines.push(`DTEND;VALUE=DATE:${toIcalDateValue(ev.endDate)}`);
    lines.push(`SUMMARY:${escapeIcalText(ev.summary)}`);
    if (ev.description) {
      lines.push(`DESCRIPTION:${escapeIcalText(ev.description)}`);
    }
    lines.push('STATUS:CONFIRMED');
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

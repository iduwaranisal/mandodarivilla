import { MongoServerError, ObjectId } from 'mongodb';
import { getDb, getRawDbAndClient } from '@/lib/mongodb';
import {
  calculateStayPricing,
  expandNightDates,
  formatDisplayDate,
  isValidISODate,
  todaySriLankaISO,
} from '@/lib/dates';
import type {
  BookingDoc,
  BookingSource,
  BookingStatus,
  DateBlockDoc,
  LockedDateInfo,
  PaymentMethod,
  PaymentStatus,
  SeasonalRateDoc,
  SiteSettings,
  VillaPackageDoc,
} from '@/types/villa';

/**
 * Mandodari Twin Villa is an exclusive private pool villa.
 * Locking 'villa' per occupied night with a MongoDB UNIQUE index { resourceKey: 1, date: 1 }
 * makes double-bookings and overlapping stays mathematically impossible even under concurrent load.
 */
export const VILLA_RESOURCE_KEY = 'villa';

export type BookingEngineResult<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      code:
        | 'VALIDATION_ERROR'
        | 'DATE_CONFLICT'
        | 'NOT_FOUND'
        | 'BOOKING_DISABLED'
        | 'SERVER_ERROR';
      error: string;
      conflictDates?: string[];
    };

export interface CreateBookingInput {
  packageSlug: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children?: number;
  guestName: string;
  guestEmail?: string;
  guestPhone: string;
  guestCountry?: string;
  arrivalTime?: string;
  specialRequests?: string;
  adminNotes?: string;
  source?: BookingSource;
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  advancePaid?: number;
  discount?: number;
  customTotalAmount?: number | null;
  isAdminAction?: boolean;
}

export interface UpdateBookingInput {
  bookingId: string;
  packageSlug?: string;
  checkIn?: string;
  checkOut?: string;
  adults?: number;
  children?: number;
  guestName?: string;
  guestEmail?: string;
  guestPhone?: string;
  guestCountry?: string;
  arrivalTime?: string;
  specialRequests?: string;
  adminNotes?: string;
  source?: BookingSource;
  status?: BookingStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  advancePaid?: number;
  discount?: number;
  customTotalAmount?: number | null;
}

export interface CreateDateBlockInput {
  startDate: string; // First blocked night YYYY-MM-DD
  endDate: string; // Checkout-style exclusive end date YYYY-MM-DD (so blocking 1 night Dec 20 is start=2026-12-20, end=2026-12-21)
  reason: string;
  blockType: 'maintenance' | 'owner_use' | 'ota_sync' | 'other';
  notes?: string;
}

function isNightLockConflictError(err: unknown): boolean {
  const isDupCode =
    (err instanceof MongoServerError && err.code === 11000) ||
    (typeof err === 'object' &&
      err !== null &&
      'code' in err &&
      (err as { code?: number }).code === 11000);

  if (!isDupCode) return false;

  const msg = err instanceof Error ? err.message : String(err);
  const keyPattern =
    typeof err === 'object' && err !== null && 'keyPattern' in err
      ? (err as { keyPattern?: Record<string, unknown> }).keyPattern
      : undefined;

  if (keyPattern && ('date' in keyPattern || 'resourceKey' in keyPattern)) {
    return true;
  }

  return msg.includes('uniq_resource_night') || msg.includes('night_locks');
}

function serializeBooking(doc: Record<string, unknown>): BookingDoc {
  return {
    id: String(doc._id),
    reference: String(doc.reference ?? ''),
    packageSlug: String(doc.packageSlug ?? ''),
    packageName: String(doc.packageName ?? ''),
    checkIn: String(doc.checkIn ?? ''),
    checkOut: String(doc.checkOut ?? ''),
    nights: Number(doc.nights ?? 0),
    lockedDates: Array.isArray(doc.lockedDates) ? (doc.lockedDates as string[]) : [],
    adults: Number(doc.adults ?? 1),
    children: Number(doc.children ?? 0),
    guestName: String(doc.guestName ?? ''),
    guestEmail: String(doc.guestEmail ?? ''),
    guestPhone: String(doc.guestPhone ?? ''),
    guestCountry: String(doc.guestCountry ?? ''),
    arrivalTime: String(doc.arrivalTime ?? ''),
    specialRequests: String(doc.specialRequests ?? ''),
    adminNotes: String(doc.adminNotes ?? ''),
    nightlyRate: doc.nightlyRate === null || doc.nightlyRate === undefined ? null : Number(doc.nightlyRate),
    subtotal: doc.subtotal === null || doc.subtotal === undefined ? null : Number(doc.subtotal),
    discount: Number(doc.discount ?? 0),
    totalAmount: doc.totalAmount === null || doc.totalAmount === undefined ? null : Number(doc.totalAmount),
    advancePaid: Number(doc.advancePaid ?? 0),
    currency: String(doc.currency ?? 'LKR'),
    paymentStatus: (doc.paymentStatus as PaymentStatus) || 'unpaid',
    paymentMethod: (doc.paymentMethod as PaymentMethod) || 'cash',
    status: (doc.status as BookingStatus) || 'pending',
    source: (doc.source as BookingSource) || 'website',
    createdAt: String(doc.createdAt ?? ''),
    updatedAt: String(doc.updatedAt ?? ''),
  };
}

function serializeDateBlock(doc: Record<string, unknown>): DateBlockDoc {
  return {
    id: String(doc._id),
    startDate: String(doc.startDate ?? ''),
    endDate: String(doc.endDate ?? ''),
    nights: Number(doc.nights ?? 0),
    lockedDates: Array.isArray(doc.lockedDates) ? (doc.lockedDates as string[]) : [],
    reason: String(doc.reason ?? ''),
    blockType: (doc.blockType as DateBlockDoc['blockType']) || 'other',
    notes: String(doc.notes ?? ''),
    createdAt: String(doc.createdAt ?? ''),
  };
}

/**
 * Fast indexed lookup of all locked night dates from today onwards (for public booking calendar).
 */
export async function getLockedDatesFrom(fromDateISO?: string): Promise<string[]> {
  const db = await getDb();
  const minDate = fromDateISO || todaySriLankaISO();
  const rows = await db
    .collection('night_locks')
    .find(
      { resourceKey: VILLA_RESOURCE_KEY, date: { $gte: minDate } },
      { projection: { date: 1, _id: 0 } }
    )
    .sort({ date: 1 })
    .toArray();

  return rows.map((r) => String(r.date));
}

/**
 * Detailed locked night lookup for the Admin Calendar (includes booking/block label & status).
 */
export async function getLockedDateDetails(
  fromDateISO: string,
  toDateISO?: string
): Promise<LockedDateInfo[]> {
  const db = await getDb();
  const dateFilter: Record<string, string> = { $gte: fromDateISO };
  if (toDateISO) {
    dateFilter.$lte = toDateISO;
  }

  const locks = await db
    .collection('night_locks')
    .find({ resourceKey: VILLA_RESOURCE_KEY, date: dateFilter })
    .sort({ date: 1 })
    .toArray();

  return locks.map((l) => ({
    date: String(l.date),
    lockType: l.lockType === 'block' ? 'block' : 'booking',
    refId: String(l.refId),
    label: l.label ? String(l.label) : undefined,
    status: l.status ? (l.status as BookingStatus) : undefined,
    source: l.source ? (l.source as BookingSource) : undefined,
  }));
}

async function generateNextReference(
  db: Awaited<ReturnType<typeof getDb>>
): Promise<string> {
  const year = todaySriLankaISO().slice(0, 4);
  const counters = db.collection<{ _id: string; seq: number }>('counters');
  const bookings = db.collection('bookings');

  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await counters.findOneAndUpdate(
      { _id: 'booking_seq' },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' }
    );
    const seq = res?.seq ?? Math.floor(1001 + Math.random() * 8999);
    const candidate = `MTV-${year}-${seq}`;

    const clash = await bookings.findOne(
      { reference: candidate },
      { projection: { _id: 1 } }
    );
    if (!clash) {
      return candidate;
    }

    // Counter fell behind existing references — self-heal past the highest existing sequence
    const existingRefs = await bookings
      .find({}, { projection: { reference: 1, _id: 0 } })
      .toArray();
    let maxSeq = seq;
    for (const r of existingRefs) {
      const m = String(r.reference ?? '').match(/-(\d+)$/);
      if (m) {
        const num = Number(m[1]);
        if (num > maxSeq) maxSeq = num;
      }
    }
    await counters.updateOne(
      { _id: 'booking_seq' },
      { $max: { seq: maxSeq } },
      { upsert: true }
    );
  }

  // Ultimate collision-free fallback
  const suffix = Math.floor(10000 + Math.random() * 89999);
  return `MTV-${year}-${suffix}`;
}

/**
 * Atomically creates a booking and locks every occupied night inside a MongoDB ACID transaction.
 * Guarantees ZERO double bookings or overlapping dates under any concurrency.
 */
export async function createAtomicBooking(
  input: CreateBookingInput
): Promise<BookingEngineResult<BookingDoc>> {
  // Basic format validation before opening database connection
  if (!isValidISODate(input.checkIn) || !isValidISODate(input.checkOut)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Please choose valid check-in and check-out dates.',
    };
  }

  const lockedDates = expandNightDates(input.checkIn, input.checkOut);
  if (lockedDates.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Check-out date must be at least 1 night after check-in.',
    };
  }

  let client: Awaited<ReturnType<typeof getRawDbAndClient>>['client'];
  let db: Awaited<ReturnType<typeof getRawDbAndClient>>['db'];
  let settingsDoc: ({ _id: string } & SiteSettings) | null;
  let pkgDoc: Record<string, unknown> | null;
  let seasonalDocs: Record<string, unknown>[];

  try {
    const conn = await getRawDbAndClient();
    client = conn.client;
    db = conn.db;

    [settingsDoc, pkgDoc, seasonalDocs] = await Promise.all([
      db.collection<{ _id: string } & SiteSettings>('site_settings').findOne({ _id: 'main' }),
      db.collection('packages').findOne({ slug: input.packageSlug }),
      db.collection('seasonal_rates').find({ active: true }).toArray(),
    ]);
  } catch (err) {
    console.error('[createAtomicBooking] Connection/Read Error:', err);
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: 'Temporary connection issue while checking live availability. Please click submit again.',
    };
  }

  const settings = settingsDoc as SiteSettings | null;
  if (!input.isAdminAction && settings && settings.onlineBookingEnabled === false) {
    return {
      ok: false,
      code: 'BOOKING_DISABLED',
      error: 'Online reservations are temporarily paused. Please contact us directly via WhatsApp or phone.',
    };
  }

  const todayISO = todaySriLankaISO();
  if (!input.isAdminAction && input.checkIn < todayISO) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Check-in date cannot be in the past.',
    };
  }

  const minNights = settings?.minNights ?? 1;
  const maxNights = settings?.maxNights ?? 30;
  if (!input.isAdminAction && lockedDates.length < minNights) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `Minimum stay is ${minNights} ${minNights === 1 ? 'night' : 'nights'}.`,
    };
  }
  if (!input.isAdminAction && lockedDates.length > maxNights) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `Maximum direct stay is ${maxNights} nights. Please contact us for extended stays.`,
    };
  }

  if (!pkgDoc || (!input.isAdminAction && pkgDoc.active === false)) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Selected villa stay option is not available.',
    };
  }

  const pkg: VillaPackageDoc = {
    id: String(pkgDoc._id),
    slug: String(pkgDoc.slug),
    name: String(pkgDoc.name),
    badge: String(pkgDoc.badge ?? ''),
    capacity: String(pkgDoc.capacity ?? ''),
    maxGuests: Number(pkgDoc.maxGuests ?? 4),
    rate: pkgDoc.rate === null || pkgDoc.rate === undefined ? null : Number(pkgDoc.rate),
    rateLabel: String(pkgDoc.rateLabel ?? ''),
    image: String(pkgDoc.image ?? ''),
    shortDesc: String(pkgDoc.shortDesc ?? ''),
    description: String(pkgDoc.description ?? ''),
    tags: Array.isArray(pkgDoc.tags) ? (pkgDoc.tags as string[]) : [],
    active: Boolean(pkgDoc.active),
    sortOrder: Number(pkgDoc.sortOrder ?? 0),
  };

  const adults = Math.max(1, Math.floor(Number(input.adults) || 1));
  const children = Math.max(0, Math.floor(Number(input.children) || 0));
  if (!input.isAdminAction && adults > pkg.maxGuests) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `${pkg.name} allows up to ${pkg.maxGuests} adults.`,
    };
  }

  const seasonalRates: SeasonalRateDoc[] = seasonalDocs.map((s) => ({
    id: String(s._id),
    label: String(s.label),
    packageSlug: String(s.packageSlug),
    startDate: String(s.startDate),
    endDate: String(s.endDate),
    nightlyRate: Number(s.nightlyRate),
    active: Boolean(s.active),
  }));

  const discount = Math.max(0, Number(input.discount) || 0);
  const pricing = calculateStayPricing(
    input.checkIn,
    input.checkOut,
    pkg.rate,
    pkg.slug,
    seasonalRates,
    discount
  );

  const finalTotal =
    input.isAdminAction && input.customTotalAmount !== undefined
      ? input.customTotalAmount
      : pricing.totalAmount;

  const finalStatus: BookingStatus = input.isAdminAction
    ? input.status || 'confirmed'
    : settings?.defaultBookingStatus || 'pending';

  const source: BookingSource = input.source || (input.isAdminAction ? 'manual' : 'website');
  const currency = settings?.currency || 'LKR';
  const nowISO = new Date().toISOString();
  const bookingId = new ObjectId();

  // Generate guaranteed-unique reference outside transaction so rollbacks never stall the sequence
  const reference = await generateNextReference(db);

  // Execute atomic multi-document transaction
  const mongoSession = client.startSession();
  try {
    let createdDoc: Record<string, unknown> | null = null;

    await mongoSession.withTransaction(async () => {
      // Only lock nights if status is active (not created as cancelled)
      if (finalStatus !== 'cancelled') {
        const lockDocs = lockedDates.map((date) => ({
          resourceKey: VILLA_RESOURCE_KEY,
          date,
          lockType: 'booking',
          refId: bookingId,
          reference,
          label: input.guestName.trim(),
          status: finalStatus,
          source,
          createdAt: nowISO,
        }));

        // Unique index { resourceKey: 1, date: 1 } guarantees ZERO overlap atomically
        await db
          .collection('night_locks')
          .insertMany(lockDocs, { ordered: true, session: mongoSession });
      }

      const advancePaid = Math.max(0, Number(input.advancePaid) || 0);
      let paymentStatus: PaymentStatus = input.paymentStatus || 'unpaid';
      if (input.isAdminAction && !input.paymentStatus && finalTotal !== null) {
        if (advancePaid >= finalTotal && finalTotal > 0) paymentStatus = 'paid';
        else if (advancePaid > 0) paymentStatus = 'partial';
      }

      const doc = {
        _id: bookingId,
        reference,
        packageSlug: pkg.slug,
        packageName: pkg.name,
        checkIn: input.checkIn,
        checkOut: input.checkOut,
        nights: lockedDates.length,
        lockedDates: finalStatus === 'cancelled' ? [] : lockedDates,
        adults,
        children,
        guestName: input.guestName.trim(),
        guestEmail: (input.guestEmail || '').trim(),
        guestPhone: input.guestPhone.trim(),
        guestCountry: (input.guestCountry || '').trim(),
        arrivalTime: (input.arrivalTime || '').trim(),
        specialRequests: (input.specialRequests || '').trim(),
        adminNotes: (input.adminNotes || '').trim(),
        nightlyRate: pricing.effectiveNightlyRate,
        subtotal: pricing.subtotal,
        discount,
        totalAmount: finalTotal,
        advancePaid,
        currency,
        paymentStatus,
        paymentMethod: input.paymentMethod || 'cash',
        status: finalStatus,
        source,
        createdAt: nowISO,
        updatedAt: nowISO,
      };

      await db.collection('bookings').insertOne(doc, { session: mongoSession });
      createdDoc = doc;
    });

    if (!createdDoc) {
      return {
        ok: false,
        code: 'SERVER_ERROR',
        error: 'Reservation could not be saved. Please try again.',
      };
    }

    return { ok: true, data: serializeBooking(createdDoc) };
  } catch (err) {
    if (isNightLockConflictError(err)) {
      const existing = await db
        .collection('night_locks')
        .find(
          { resourceKey: VILLA_RESOURCE_KEY, date: { $in: lockedDates } },
          { projection: { date: 1, _id: 0 } }
        )
        .sort({ date: 1 })
        .toArray();
      const conflictDates = existing.map((e) => String(e.date));
      const readable = conflictDates.slice(0, 4).map(formatDisplayDate).join(', ');
      return {
        ok: false,
        code: 'DATE_CONFLICT',
        conflictDates,
        error:
          conflictDates.length > 0
            ? `Sorry, these night(s) are already booked or blocked: ${readable}${
                conflictDates.length > 4 ? ` (+${conflictDates.length - 4} more)` : ''
              }. Please pick different dates.`
            : 'Those dates were just reserved by another guest. Please pick different dates.',
      };
    }
    console.error('[createAtomicBooking] Error:', err);
    return {
      ok: false,
      code: 'SERVER_ERROR',
      error: 'Unable to complete booking right now. Please try again.',
    };
  } finally {
    await mongoSession.endSession();
  }
}

/**
 * Atomically updates a booking (dates, status, payment, guest info).
 * - Moving to 'cancelled' releases its night_locks immediately.
 * - Changing dates or reactivating from 'cancelled' verifies zero conflicts via unique index inside a transaction.
 */
export async function updateBookingAtomic(
  input: UpdateBookingInput
): Promise<BookingEngineResult<BookingDoc>> {
  if (!ObjectId.isValid(input.bookingId)) {
    return { ok: false, code: 'NOT_FOUND', error: 'Invalid booking ID.' };
  }

  const { client, db } = await getRawDbAndClient();
  const bookingObjId = new ObjectId(input.bookingId);

  const existing = await db.collection('bookings').findOne({ _id: bookingObjId });
  if (!existing) {
    return { ok: false, code: 'NOT_FOUND', error: 'Booking not found.' };
  }

  const nextCheckIn = input.checkIn ?? String(existing.checkIn);
  const nextCheckOut = input.checkOut ?? String(existing.checkOut);
  const nextStatus: BookingStatus = input.status ?? (existing.status as BookingStatus);
  const nextPackageSlug = input.packageSlug ?? String(existing.packageSlug);
  const nextGuestName = input.guestName !== undefined ? input.guestName.trim() : String(existing.guestName);
  const nextSource: BookingSource = input.source ?? (existing.source as BookingSource);

  if (!isValidISODate(nextCheckIn) || !isValidISODate(nextCheckOut)) {
    return { ok: false, code: 'VALIDATION_ERROR', error: 'Invalid check-in or check-out date.' };
  }

  const nextNights = expandNightDates(nextCheckIn, nextCheckOut);
  if (nextNights.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Check-out date must be after check-in date.',
    };
  }

  const nextDiscount = input.discount !== undefined ? Math.max(0, Number(input.discount) || 0) : Number(existing.discount ?? 0);
  const datesOrPkgChanged =
    nextCheckIn !== String(existing.checkIn) ||
    nextCheckOut !== String(existing.checkOut) ||
    nextPackageSlug !== String(existing.packageSlug) ||
    nextDiscount !== Number(existing.discount ?? 0);

  let nextPackageName = String(existing.packageName);
  let nextNightlyRate = existing.nightlyRate === null ? null : Number(existing.nightlyRate);
  let nextSubtotal = existing.subtotal === null ? null : Number(existing.subtotal);
  let nextTotalAmount = existing.totalAmount === null ? null : Number(existing.totalAmount);

  if (datesOrPkgChanged) {
    const [pkgDoc, seasonalDocs] = await Promise.all([
      db.collection('packages').findOne({ slug: nextPackageSlug }),
      db.collection('seasonal_rates').find({ active: true }).toArray(),
    ]);

    if (pkgDoc) {
      nextPackageName = String(pkgDoc.name);
      const baseRate = pkgDoc.rate === null || pkgDoc.rate === undefined ? null : Number(pkgDoc.rate);
      const seasonalRates: SeasonalRateDoc[] = seasonalDocs.map((s) => ({
        id: String(s._id),
        label: String(s.label),
        packageSlug: String(s.packageSlug),
        startDate: String(s.startDate),
        endDate: String(s.endDate),
        nightlyRate: Number(s.nightlyRate),
        active: Boolean(s.active),
      }));
      const pricing = calculateStayPricing(
        nextCheckIn,
        nextCheckOut,
        baseRate,
        nextPackageSlug,
        seasonalRates,
        nextDiscount
      );
      nextNightlyRate = pricing.effectiveNightlyRate;
      nextSubtotal = pricing.subtotal;
      nextTotalAmount = pricing.totalAmount;
    }
  }

  if (input.customTotalAmount !== undefined) {
    nextTotalAmount = input.customTotalAmount;
  }

  const nowISO = new Date().toISOString();
  const mongoSession = client.startSession();

  try {
    let updatedDoc: Record<string, unknown> | null = null;

    await mongoSession.withTransaction(async () => {
      // Remove existing locks for this booking first inside the transaction
      await db
        .collection('night_locks')
        .deleteMany({ refId: bookingObjId }, { session: mongoSession });

      // If booking remains active (not cancelled), acquire all target night locks atomically
      if (nextStatus !== 'cancelled') {
        const lockDocs = nextNights.map((date) => ({
          resourceKey: VILLA_RESOURCE_KEY,
          date,
          lockType: 'booking',
          refId: bookingObjId,
          reference: String(existing.reference),
          label: nextGuestName,
          status: nextStatus,
          source: nextSource,
          createdAt: nowISO,
        }));

        await db
          .collection('night_locks')
          .insertMany(lockDocs, { ordered: true, session: mongoSession });
      }

      const updateFields = {
        packageSlug: nextPackageSlug,
        packageName: nextPackageName,
        checkIn: nextCheckIn,
        checkOut: nextCheckOut,
        nights: nextNights.length,
        lockedDates: nextStatus === 'cancelled' ? [] : nextNights,
        adults: input.adults !== undefined ? Math.max(1, Math.floor(input.adults)) : Number(existing.adults),
        children: input.children !== undefined ? Math.max(0, Math.floor(input.children)) : Number(existing.children ?? 0),
        guestName: nextGuestName,
        guestEmail: input.guestEmail !== undefined ? input.guestEmail.trim() : String(existing.guestEmail ?? ''),
        guestPhone: input.guestPhone !== undefined ? input.guestPhone.trim() : String(existing.guestPhone ?? ''),
        guestCountry: input.guestCountry !== undefined ? input.guestCountry.trim() : String(existing.guestCountry ?? ''),
        arrivalTime: input.arrivalTime !== undefined ? input.arrivalTime.trim() : String(existing.arrivalTime ?? ''),
        specialRequests: input.specialRequests !== undefined ? input.specialRequests.trim() : String(existing.specialRequests ?? ''),
        adminNotes: input.adminNotes !== undefined ? input.adminNotes.trim() : String(existing.adminNotes ?? ''),
        nightlyRate: nextNightlyRate,
        subtotal: nextSubtotal,
        discount: nextDiscount,
        totalAmount: nextTotalAmount,
        advancePaid: input.advancePaid !== undefined ? Math.max(0, Number(input.advancePaid) || 0) : Number(existing.advancePaid ?? 0),
        paymentStatus: input.paymentStatus ?? (existing.paymentStatus as PaymentStatus),
        paymentMethod: input.paymentMethod ?? (existing.paymentMethod as PaymentMethod),
        status: nextStatus,
        source: nextSource,
        updatedAt: nowISO,
      };

      const res = await db
        .collection('bookings')
        .findOneAndUpdate(
          { _id: bookingObjId },
          { $set: updateFields },
          { returnDocument: 'after', session: mongoSession }
        );
      updatedDoc = res as Record<string, unknown> | null;
    });

    if (!updatedDoc) {
      return { ok: false, code: 'NOT_FOUND', error: 'Booking update failed.' };
    }

    return { ok: true, data: serializeBooking(updatedDoc) };
  } catch (err) {
    if (isNightLockConflictError(err)) {
      const existingConflicts = await db
        .collection('night_locks')
        .find(
          {
            resourceKey: VILLA_RESOURCE_KEY,
            date: { $in: nextNights },
            refId: { $ne: bookingObjId },
          },
          { projection: { date: 1, _id: 0 } }
        )
        .sort({ date: 1 })
        .toArray();
      const conflictDates = existingConflicts.map((c) => String(c.date));
      const readable = conflictDates.slice(0, 4).map(formatDisplayDate).join(', ');
      return {
        ok: false,
        code: 'DATE_CONFLICT',
        conflictDates,
        error: `Cannot update dates/status — conflict on night(s): ${readable}. Original booking remains unchanged.`,
      };
    }
    console.error('[updateBookingAtomic] Error:', err);
    return { ok: false, code: 'SERVER_ERROR', error: 'Unable to update booking.' };
  } finally {
    await mongoSession.endSession();
  }
}

export async function deleteBookingAtomic(bookingId: string): Promise<BookingEngineResult<{ id: string }>> {
  if (!ObjectId.isValid(bookingId)) {
    return { ok: false, code: 'NOT_FOUND', error: 'Invalid booking ID.' };
  }
  const { client, db } = await getRawDbAndClient();
  const objId = new ObjectId(bookingId);
  const mongoSession = client.startSession();
  try {
    await mongoSession.withTransaction(async () => {
      await db.collection('night_locks').deleteMany({ refId: objId }, { session: mongoSession });
      await db.collection('bookings').deleteOne({ _id: objId }, { session: mongoSession });
    });
    return { ok: true, data: { id: bookingId } };
  } catch (err) {
    console.error('[deleteBookingAtomic] Error:', err);
    return { ok: false, code: 'SERVER_ERROR', error: 'Failed to delete booking.' };
  } finally {
    await mongoSession.endSession();
  }
}

/**
 * Atomically blocks a date range (for maintenance, owner use, or external OTA sync).
 * Fails cleanly with conflict dates if any night is already reserved or blocked.
 */
export async function createDateBlockAtomic(
  input: CreateDateBlockInput
): Promise<BookingEngineResult<DateBlockDoc>> {
  if (!isValidISODate(input.startDate) || !isValidISODate(input.endDate)) {
    return { ok: false, code: 'VALIDATION_ERROR', error: 'Invalid start or end date.' };
  }
  const lockedDates = expandNightDates(input.startDate, input.endDate);
  if (lockedDates.length === 0) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'End date must be at least 1 day after start date.',
    };
  }

  const { client, db } = await getRawDbAndClient();
  const blockId = new ObjectId();
  const nowISO = new Date().toISOString();
  const mongoSession = client.startSession();

  try {
    const doc = {
      _id: blockId,
      startDate: input.startDate,
      endDate: input.endDate,
      nights: lockedDates.length,
      lockedDates,
      reason: input.reason.trim() || 'Blocked by Admin',
      blockType: input.blockType,
      notes: (input.notes || '').trim(),
      createdAt: nowISO,
    };

    await mongoSession.withTransaction(async () => {
      const lockDocs = lockedDates.map((date) => ({
        resourceKey: VILLA_RESOURCE_KEY,
        date,
        lockType: 'block',
        refId: blockId,
        label: doc.reason,
        createdAt: nowISO,
      }));
      await db
        .collection('night_locks')
        .insertMany(lockDocs, { ordered: true, session: mongoSession });
      await db.collection('date_blocks').insertOne(doc, { session: mongoSession });
    });

    return { ok: true, data: serializeDateBlock(doc) };
  } catch (err) {
    if (isNightLockConflictError(err)) {
      const existing = await db
        .collection('night_locks')
        .find(
          { resourceKey: VILLA_RESOURCE_KEY, date: { $in: lockedDates } },
          { projection: { date: 1, _id: 0 } }
        )
        .sort({ date: 1 })
        .toArray();
      const conflictDates = existing.map((e) => String(e.date));
      return {
        ok: false,
        code: 'DATE_CONFLICT',
        conflictDates,
        error: `Cannot block dates — night(s) already booked or blocked: ${conflictDates
          .slice(0, 4)
          .map(formatDisplayDate)
          .join(', ')}.`,
      };
    }
    console.error('[createDateBlockAtomic] Error:', err);
    return { ok: false, code: 'SERVER_ERROR', error: 'Failed to block dates.' };
  } finally {
    await mongoSession.endSession();
  }
}

export async function deleteDateBlockAtomic(blockId: string): Promise<BookingEngineResult<{ id: string }>> {
  if (!ObjectId.isValid(blockId)) {
    return { ok: false, code: 'NOT_FOUND', error: 'Invalid block ID.' };
  }
  const { client, db } = await getRawDbAndClient();
  const objId = new ObjectId(blockId);
  const mongoSession = client.startSession();
  try {
    await mongoSession.withTransaction(async () => {
      await db.collection('night_locks').deleteMany({ refId: objId }, { session: mongoSession });
      await db.collection('date_blocks').deleteOne({ _id: objId }, { session: mongoSession });
    });
    return { ok: true, data: { id: blockId } };
  } catch (err) {
    console.error('[deleteDateBlockAtomic] Error:', err);
    return { ok: false, code: 'SERVER_ERROR', error: 'Failed to unblock dates.' };
  } finally {
    await mongoSession.endSession();
  }
}

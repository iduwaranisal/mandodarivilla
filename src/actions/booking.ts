'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireAdminAction } from '@/lib/auth';
import {
  createAtomicBooking,
  createDateBlockAtomic,
  deleteBookingAtomic,
  deleteDateBlockAtomic,
  updateBookingAtomic,
  type BookingEngineResult,
} from '@/lib/booking-engine';
import type {
  BlockScope,
  BookingDoc,
  BookingSource,
  BookingStatus,
  DateBlockDoc,
  PaymentMethod,
  PaymentStatus,
  VillaUnitKey,
} from '@/types/villa';

function revalidateBookingViews() {
  revalidatePath('/booking');
  revalidatePath('/admin');
  revalidatePath('/admin/bookings');
  revalidatePath('/admin/calendar');
}

const publicBookingSchema = z.object({
  packageSlug: z.string().trim().min(1, 'Please select a villa option.'),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid check-in date.'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid check-out date.'),
  adults: z.coerce.number().int().min(1).max(10),
  children: z.coerce.number().int().min(0).max(10).optional().default(0),
  guestName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  guestEmail: z.string().trim().email('Please enter a valid email address.').or(z.literal('')).optional().default(''),
  guestPhone: z.string().trim().min(7, 'Please enter a valid phone or WhatsApp number.').max(40),
  guestCountry: z.string().trim().max(80).optional().default(''),
  arrivalTime: z.string().trim().max(60).optional().default(''),
  specialRequests: z.string().trim().max(1000).optional().default(''),
});

export async function submitPublicBookingAction(
  input: z.input<typeof publicBookingSchema>
): Promise<BookingEngineResult<BookingDoc>> {
  const parsed = publicBookingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Please check your booking details.',
    };
  }

  const result = await createAtomicBooking({
    ...parsed.data,
    source: 'website',
    isAdminAction: false,
  });

  if (result.ok) {
    revalidateBookingViews();
  }

  return result;
}

const manualBookingSchema = z.object({
  packageSlug: z.string().trim().min(1, 'Package is required.'),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid check-in date.'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid check-out date.'),
  adults: z.coerce.number().int().min(1).max(20),
  children: z.coerce.number().int().min(0).max(20).optional().default(0),
  guestName: z.string().trim().min(2, 'Guest name is required.').max(120),
  guestEmail: z.string().trim().max(120).optional().default(''),
  guestPhone: z.string().trim().min(4, 'Guest phone is required.').max(40),
  guestCountry: z.string().trim().max(80).optional().default(''),
  arrivalTime: z.string().trim().max(60).optional().default(''),
  specialRequests: z.string().trim().max(1000).optional().default(''),
  adminNotes: z.string().trim().max(1000).optional().default(''),
  source: z
    .enum(['website', 'manual', 'whatsapp', 'booking_com', 'airbnb', 'other'])
    .optional()
    .default('manual'),
  status: z
    .enum(['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled'])
    .optional()
    .default('confirmed'),
  paymentStatus: z.enum(['unpaid', 'partial', 'paid']).optional().default('unpaid'),
  paymentMethod: z
    .enum(['cash', 'card', 'bank_transfer', 'online', 'other'])
    .optional()
    .default('cash'),
  advancePaid: z.coerce.number().min(0).optional().default(0),
  discount: z.coerce.number().min(0).optional().default(0),
  customTotalAmount: z.number().min(0).nullable().optional(),
  preferredUnit: z.enum(['auto', 'wing_a', 'wing_b']).optional().default('auto'),
});

export async function createManualBookingAction(
  input: z.input<typeof manualBookingSchema>
): Promise<BookingEngineResult<BookingDoc>> {
  await requireAdminAction();
  const parsed = manualBookingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Invalid booking data.',
    };
  }

  const result = await createAtomicBooking({
    ...parsed.data,
    isAdminAction: true,
  });

  if (result.ok) {
    revalidateBookingViews();
  }

  return result;
}

export async function updateBookingAction(input: {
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
  preferredUnit?: VillaUnitKey | 'auto';
}): Promise<BookingEngineResult<BookingDoc>> {
  await requireAdminAction();
  const result = await updateBookingAtomic(input);
  if (result.ok) {
    revalidateBookingViews();
  }
  return result;
}

export async function deleteBookingAction(
  bookingId: string
): Promise<BookingEngineResult<{ id: string }>> {
  await requireAdminAction();
  const result = await deleteBookingAtomic(bookingId);
  if (result.ok) {
    revalidateBookingViews();
  }
  return result;
}

const dateBlockSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date.'),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date.'),
  reason: z.string().trim().min(2, 'Please provide a reason for blocking.').max(140),
  blockType: z.enum(['maintenance', 'owner_use', 'ota_sync', 'other']),
  scope: z.enum(['entire_villa', 'wing_a', 'wing_b']).optional().default('entire_villa') as z.ZodType<BlockScope>,
  notes: z.string().trim().max(500).optional().default(''),
});

export async function createDateBlockAction(
  input: z.input<typeof dateBlockSchema>
): Promise<BookingEngineResult<DateBlockDoc>> {
  await requireAdminAction();
  const parsed = dateBlockSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: parsed.error.issues[0]?.message || 'Invalid date block input.',
    };
  }

  const result = await createDateBlockAtomic(parsed.data);
  if (result.ok) {
    revalidateBookingViews();
  }
  return result;
}

export async function deleteDateBlockAction(
  blockId: string
): Promise<BookingEngineResult<{ id: string }>> {
  await requireAdminAction();
  const result = await deleteDateBlockAtomic(blockId);
  if (result.ok) {
    revalidateBookingViews();
  }
  return result;
}

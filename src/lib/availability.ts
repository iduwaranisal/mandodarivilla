import { addDaysISO, expandNightDates } from '@/lib/dates';
import type { InventoryMode, UnitLocksMap, VillaUnitKey } from '@/types/villa';

export interface UnitLockSets {
  wing_a: Set<string>;
  wing_b: Set<string>;
}

export function toUnitLockSets(map: UnitLocksMap): UnitLockSets {
  return {
    wing_a: new Set(map.wing_a),
    wing_b: new Set(map.wing_b),
  };
}

export function formatUnitsBadge(units: VillaUnitKey[]): string {
  if (units.length >= 2) return 'Full Villa (Room 1 + 2)';
  if (units[0] === 'wing_b') return 'Room 2 (Wing B)';
  return 'Room 1 (Wing A)';
}

/**
 * Status of a single night for a given package inventoryMode:
 * - 'open': fully available (2/2 rooms free)
 * - 'partial': 1 room already booked, 1 room still available (ONLY returned for single_wing auto mode)
 * - 'booked': unavailable for the selected option
 */
export function getNightAvailability(
  iso: string,
  sets: UnitLockSets,
  inventoryMode: InventoryMode,
  preferredUnit: VillaUnitKey | 'auto' = 'auto'
): 'open' | 'partial' | 'booked' {
  const aBusy = sets.wing_a.has(iso);
  const bBusy = sets.wing_b.has(iso);

  if (inventoryMode === 'entire_villa') {
    return aBusy || bBusy ? 'booked' : 'open';
  }

  if (preferredUnit === 'wing_a') return aBusy ? 'booked' : 'open';
  if (preferredUnit === 'wing_b') return bBusy ? 'booked' : 'open';

  if (aBusy && bBusy) return 'booked';
  if (aBusy || bBusy) return 'partial';
  return 'open';
}

/**
 * Checks whether a continuous stay [checkIn, checkOut) can be accommodated without switching rooms.
 */
export function isRangeAvailableForMode(
  checkIn: string,
  checkOut: string,
  sets: UnitLockSets,
  inventoryMode: InventoryMode,
  preferredUnit: VillaUnitKey | 'auto' = 'auto'
): boolean {
  const nights = expandNightDates(checkIn, checkOut);
  if (nights.length === 0) return false;

  if (inventoryMode === 'entire_villa') {
    return nights.every((d) => !sets.wing_a.has(d) && !sets.wing_b.has(d));
  }

  if (preferredUnit === 'wing_a') {
    return nights.every((d) => !sets.wing_a.has(d));
  }
  if (preferredUnit === 'wing_b') {
    return nights.every((d) => !sets.wing_b.has(d));
  }

  const aFreeAll = nights.every((d) => !sets.wing_a.has(d));
  const bFreeAll = nights.every((d) => !sets.wing_b.has(d));
  return aFreeAll || bFreeAll;
}

/**
 * Returns the furthest valid morning checkout date starting from checkInISO
 * without crossing any unavailable night (or breaking single-room continuity).
 */
export function getMaxCheckoutForCheckIn(
  checkInISO: string,
  sets: UnitLockSets,
  inventoryMode: InventoryMode
): string | null {
  if (inventoryMode === 'entire_villa') {
    for (let i = 1; i <= 180; i++) {
      const d = addDaysISO(checkInISO, i);
      if (sets.wing_a.has(d) || sets.wing_b.has(d)) {
        return d;
      }
    }
    return null;
  }

  // For single_wing, find max continuous free run on wing_a and on wing_b, take the longer one!
  const aCanStart = !sets.wing_a.has(checkInISO);
  const bCanStart = !sets.wing_b.has(checkInISO);

  const findLimit = (set: Set<string>, canStart: boolean): string | null => {
    if (!canStart) return checkInISO;
    for (let i = 1; i <= 180; i++) {
      const d = addDaysISO(checkInISO, i);
      if (set.has(d)) return d;
    }
    return null; // Unbounded
  };

  const limitA = findLimit(sets.wing_a, aCanStart);
  const limitB = findLimit(sets.wing_b, bCanStart);

  if (limitA === null || limitB === null) return null;
  return limitA > limitB ? limitA : limitB;
}

export function findNextAvailableRangeForMode(
  todayISO: string,
  sets: UnitLockSets,
  inventoryMode: InventoryMode,
  desiredNights = 2
): { checkIn: string; checkOut: string } {
  for (let offset = 1; offset <= 180; offset++) {
    const start = addDaysISO(todayISO, offset);
    const end = addDaysISO(start, desiredNights);
    if (isRangeAvailableForMode(start, end, sets, inventoryMode)) {
      return { checkIn: start, checkOut: end };
    }
  }
  for (let offset = 1; offset <= 180; offset++) {
    const start = addDaysISO(todayISO, offset);
    const end = addDaysISO(start, 1);
    if (isRangeAvailableForMode(start, end, sets, inventoryMode)) {
      return { checkIn: start, checkOut: end };
    }
  }
  return { checkIn: addDaysISO(todayISO, 1), checkOut: addDaysISO(todayISO, 2) };
}

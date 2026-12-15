import type { User } from '../types';

export type WeightUnit = 'kg' | 'lbs';

/**
 * Get the user's preferred weight unit, defaulting to kg
 */
export function getPreferredWeightUnit(user?: User | null): WeightUnit {
  return user?.preferences?.weightUnit || 'kg';
}

/**
 * Convert weight from kg to lbs
 */
export function kgToLbs(kg: number): number {
  return kg * 2.20462;
}

/**
 * Convert weight from lbs to kg
 */
export function lbsToKg(lbs: number): number {
  return lbs / 2.20462;
}

/**
 * Convert weight to user's preferred unit
 * @param weightKg - Weight in kilograms (stored format)
 * @param user - User object with preferences
 * @returns Weight in user's preferred unit
 */
export function convertWeightForDisplay(weightKg: number, user?: User | null): number {
  const preferredUnit = getPreferredWeightUnit(user);
  return preferredUnit === 'lbs' ? kgToLbs(weightKg) : weightKg;
}

/**
 * Convert weight from user's preferred unit to kg (for storage)
 * @param weight - Weight in user's preferred unit
 * @param user - User object with preferences
 * @returns Weight in kilograms
 */
export function convertWeightForStorage(weight: number, user?: User | null): number {
  const preferredUnit = getPreferredWeightUnit(user);
  return preferredUnit === 'lbs' ? lbsToKg(weight) : weight;
}

/**
 * Format weight for display with appropriate unit label
 * @param weightKg - Weight in kilograms (stored format)
 * @param user - User object with preferences
 * @returns Formatted string like "100kg" or "220lbs"
 */
export function formatWeight(weightKg: number, user?: User | null): string {
  const preferredUnit = getPreferredWeightUnit(user);
  const convertedWeight = convertWeightForDisplay(weightKg, user);
  const rounded = Math.round(convertedWeight * 10) / 10; // Round to 1 decimal
  return `${rounded}${preferredUnit}`;
}

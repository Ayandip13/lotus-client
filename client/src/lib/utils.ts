import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Returns true if the given date is strictly before today (00:00:00 local time).
 * Used to protect past records from deletion in the UI.
 */
export function isPastDate(date: Date | string): boolean {
  const targetTime = new Date(date).getTime();
  if (Number.isNaN(targetTime)) return false;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return targetTime < startOfToday.getTime();
}

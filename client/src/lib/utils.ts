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

export function isFutureDate(date: Date | string): boolean {
  const targetTime = new Date(date).getTime();
  if (Number.isNaN(targetTime)) return false;

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  return targetTime > endOfToday.getTime();
}

/**
 * Resolves a relative /uploads/... attachment URL against the backend server root
 * when VITE_API_BASE_URL points to an external host (e.g. Render).
 */
export function resolveAttachmentUrl(url: string): string {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  const apiBase = import.meta.env.VITE_API_BASE_URL || '/api';
  const serverRoot = apiBase.replace(/\/api\/?$/, '');
  return `${serverRoot}${url.startsWith('/') ? '' : '/'}${url}`;
}

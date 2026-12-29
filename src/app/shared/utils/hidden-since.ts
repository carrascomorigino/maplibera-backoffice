import { localIsoDate } from './today';

/** The privacy policy keeps what the app does not show for 6 months at most. Remind 1 month before. */
export const REMINDER_MONTHS = 5;

export interface DatedItem {
  status: 'draft' | 'published' | 'paused';
  createdAt?: string;
  updatedAt?: string;
  pausedAt?: string;
  trashedAt?: string;
}

/**
 * Since when the app does not show the item, or null when no valid date is stored. A draft was never
 * shown, so an edit does not start its time again. Neither does the trash, for a draft or a paused
 * item: only an item that was published until then counts from the day it was removed.
 */
export function hiddenSince(item: DatedItem): Date | null {
  const stored = {
    draft: item.createdAt,
    paused: item.pausedAt ?? item.updatedAt,
    published: item.trashedAt,
  }[item.status];
  const date = new Date(stored ?? NaN);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `today` is `YYYY-MM-DD`. An item without a date counts as old: nobody can say that it is not. */
export function isOldHiddenItem(item: DatedItem, today: string): boolean {
  if (item.status === 'published' && !item.trashedAt) {
    return false;
  }
  const since = hiddenSince(item);
  return since === null || localIsoDate(since) <= monthsBefore(today, REMINDER_MONTHS);
}

function monthsBefore(day: string, months: number): string {
  const [year, month, date] = day.split('-').map(Number);
  // Day 0 is the last day of the month before, so 31 July minus 5 months is the end of February.
  const lastDay = new Date(year, month - months, 0).getDate();
  return localIsoDate(new Date(year, month - 1 - months, Math.min(date, lastDay)));
}

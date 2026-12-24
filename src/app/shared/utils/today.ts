import { InjectionToken } from '@angular/core';

/** `YYYY-MM-DD` of the user's own calendar day. `toISOString()` would give the UTC day, which is
 * already tomorrow during the evening in Peru. */
export function localIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Reads the current day. A token, so tests can fix the date. */
export const TODAY = new InjectionToken<() => string>('TODAY', {
  providedIn: 'root',
  factory: () => () => localIsoDate(new Date()),
});

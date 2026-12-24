import { TestBed } from '@angular/core/testing';
import { TODAY, localIsoDate } from './today';

describe('today', () => {
  it('formats the local calendar day, not the UTC day', () => {
    expect(localIsoDate(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(localIsoDate(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('provides the current local day by default', () => {
    expect(TestBed.inject(TODAY)()).toBe(localIsoDate(new Date()));
  });
});

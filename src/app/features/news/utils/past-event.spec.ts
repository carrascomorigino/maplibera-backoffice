import { isPastEvent } from './past-event';

describe('isPastEvent', () => {
  const today = '2026-12-23';

  it('is true for an event dated before today', () => {
    expect(isPastEvent({ category: 'event', eventDate: '2026-12-22' }, today)).toBe(true);
  });

  it('is false on the day of the event and before it', () => {
    expect(isPastEvent({ category: 'event', eventDate: '2026-12-23' }, today)).toBe(false);
    expect(isPastEvent({ category: 'event', eventDate: '2027-01-01' }, today)).toBe(false);
  });

  it('ignores a time part in the stored date', () => {
    expect(isPastEvent({ category: 'event', eventDate: '2026-12-23T00:00:00.000Z' }, today)).toBe(
      false,
    );
  });

  it('is false for news and for an event without a date', () => {
    expect(isPastEvent({ category: 'news', eventDate: '2026-01-01' }, today)).toBe(false);
    expect(isPastEvent({ category: 'event' }, today)).toBe(false);
    expect(isPastEvent({ category: 'event', eventDate: null }, today)).toBe(false);
  });
});

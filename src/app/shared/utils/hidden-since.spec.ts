import { DatedItem, hiddenSince, isOldHiddenItem } from './hidden-since';

const at = (day: string) => `${day}T12:00:00.000Z`;

describe('hiddenSince', () => {
  const dates = {
    createdAt: at('2026-01-01'),
    updatedAt: at('2026-02-01'),
    pausedAt: at('2026-03-01'),
    trashedAt: at('2026-04-01'),
  };

  it.each<[string, DatedItem, string]>([
    ['a draft from its creation', { ...dates, status: 'draft' }, dates.createdAt],
    ['a paused item from the pause', { ...dates, status: 'paused' }, dates.pausedAt],
    [
      'an old paused item from its last change',
      { ...dates, status: 'paused', pausedAt: undefined },
      dates.updatedAt,
    ],
    ['a published item from its removal', { ...dates, status: 'published' }, dates.trashedAt],
  ])('counts %s', (_what, item, expected) => {
    expect(hiddenSince(item)?.toISOString()).toBe(expected);
  });

  it.each([undefined, '', 'yesterday'])('gives null for the date %s', (createdAt) => {
    expect(hiddenSince({ status: 'draft', createdAt })).toBeNull();
  });
});

describe('isOldHiddenItem', () => {
  const draft = (day: string): DatedItem => ({ status: 'draft', createdAt: at(day) });

  it.each([
    ['2026-07-15', '2026-02-15', true],
    ['2026-07-15', '2026-02-16', false],
    ['2026-07-31', '2026-02-28', true],
    ['2026-07-31', '2026-03-01', false],
    ['2026-03-10', '2025-10-10', true],
    ['2026-03-10', '2025-10-11', false],
  ])('on %s, a draft of %s: %s', (today, created, expected) => {
    expect(isOldHiddenItem(draft(created), today)).toBe(expected);
  });

  it('never lists what the app shows', () => {
    const item: DatedItem = { status: 'published', createdAt: at('2020-01-01') };

    expect(isOldHiddenItem(item, '2026-07-15')).toBe(false);
  });

  it('lists an item without a date', () => {
    expect(isOldHiddenItem({ status: 'paused' }, '2026-07-15')).toBe(true);
  });
});

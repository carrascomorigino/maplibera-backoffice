import { signal } from '@angular/core';
import { DeletedForever, TrashStore, TrashedItem } from '../utils/trash-bin';

export function makeTrashedItem(overrides: Partial<TrashedItem> = {}): TrashedItem {
  return {
    id: 'a',
    slug: 'item-a',
    status: 'draft',
    trashedAt: '2026-12-01T12:00:00.000Z',
    translations: { en: { title: 'Item A' } },
    ...overrides,
  };
}

/** Test double for TrashBin. `stored` is what the backend would answer on `load()`. */
export class FakeTrash implements TrashStore {
  readonly items = signal<readonly TrashedItem[]>([]);
  readonly pendingIds = signal<ReadonlySet<string>>(new Set());
  stored: TrashedItem[] = [];

  isPending = (id: string): boolean => this.pendingIds().has(id);

  load = vi.fn(async (): Promise<void> => {
    this.items.set(this.stored);
  });

  restore = vi.fn(async (id: string): Promise<void> => {
    this.items.update((items) => items.filter((item) => item.id !== id));
  });

  deleteForever = vi.fn(async (id: string): Promise<DeletedForever> => {
    this.items.update((items) => items.filter((item) => item.id !== id));
    return { deletedPhotos: 0, keptPhotos: 0 };
  });
}

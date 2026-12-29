import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Signal, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { DatedItem } from './hidden-since';
import { TitledItem } from './item-title';
import { PendingIds } from './pending-ids';

/** The fields that every kind of content has. */
export interface ContentItem extends TitledItem, DatedItem {
  id: string;
}

export interface TrashedItem extends ContentItem {
  trashedAt: string;
  /** A "delete forever" began and did not finish. The item cannot be restored any more. */
  deletionStartedAt?: string;
}

export interface DeletedForever {
  deletedPhotos: number;
  /** Photos that another item shows too, so they were not deleted. */
  keptPhotos: number;
}

/** What the trash dialog needs. Every feature service exposes one as `trash`. */
export interface TrashStore {
  readonly items: Signal<readonly TrashedItem[]>;
  isPending(id: string): boolean;
  load(): Promise<void>;
  restore(id: string): Promise<void>;
  deleteForever(id: string): Promise<DeletedForever>;
}

/**
 * The trash of one content type. The list is read only when the user opens the trash.
 * `onRestored` gives the item back to the service that owns the live list; `refreshList` reads that
 * list again when it turned out to be out of date.
 */
export class TrashBin<T extends { id: string }> implements TrashStore {
  private readonly pending = new PendingIds();
  private readonly state = signal<readonly TrashedItem[]>([]);

  readonly items = this.state.asReadonly();

  constructor(
    private readonly http: HttpClient,
    private readonly baseUrl: string,
    private readonly onRestored: (item: T) => void,
    private readonly refreshList: () => Promise<void>,
  ) {}

  isPending(id: string): boolean {
    return this.pending.has(id);
  }

  async load(): Promise<void> {
    this.state.set(await firstValueFrom(this.http.get<TrashedItem[]>(`${this.baseUrl}/trash`)));
  }

  async restore(id: string): Promise<void> {
    let restored: T;
    try {
      restored = await this.pending.track(id, () =>
        firstValueFrom(this.http.post<T>(`${this.baseUrl}/trash/${id}/restore`, {})),
      );
    } catch (error) {
      // Not in the trash any more, for example restored in another tab.
      if (error instanceof HttpErrorResponse && error.status === 404) {
        await Promise.all([this.load(), this.refreshList()]);
      }
      throw error;
    }
    this.remove(id);
    this.onRestored(restored);
  }

  /** Deletes the item and its uploaded photos on the server. There is no way back. */
  async deleteForever(id: string): Promise<DeletedForever> {
    try {
      const result = await this.pending.track(id, () =>
        firstValueFrom(this.http.delete<DeletedForever>(`${this.baseUrl}/trash/${id}`)),
      );
      this.remove(id);
      return result;
    } catch (error) {
      // The server can have started: read what is true now. The first error is the one to show.
      const gone = error instanceof HttpErrorResponse && error.status === 404;
      await Promise.allSettled([this.load(), ...(gone ? [this.refreshList()] : [])]);
      throw error;
    }
  }

  private remove(id: string): void {
    this.state.update((items) => items.filter((item) => item.id !== id));
  }
}

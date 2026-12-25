import { GalleryImagePayload } from '../../../shared/models/gallery-image.model';
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { firstValueFrom } from 'rxjs';
import { PendingIds } from '../../../shared/utils/pending-ids';
import { TrashBin } from '../../../shared/utils/trash-bin';
import {
  PublicFigure,
  PublicFigureGroup,
  PublicFigureSocialLinks,
  PublicFigureStatus,
  PublicFigureTranslation,
} from '../models/public-figure.model';
import { ContentLanguage } from '../../guide/models/content-language.model';

export interface PublicFigureSharedFields {
  images?: GalleryImagePayload[];
  videoUrl?: string;
  countryCode?: string;
  sourceUrl: string;
  sourceDate: string;
  socialLinks: PublicFigureSocialLinks;
}

export interface PublicFigureCreateInput {
  group: PublicFigureGroup;
  slug: string;
  sharedFields: PublicFigureSharedFields;
  language: ContentLanguage;
  translation: PublicFigureTranslation;
}

@Injectable({ providedIn: 'root' })
export class PublicFigureService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/public-figures`;

  private readonly pending = new PendingIds();

  private readonly state = signal<PublicFigure[]>([]);

  /** Removed items. `delete` sends an item here; restoring one puts it back in the list. */
  readonly trash = new TrashBin<PublicFigure>(
    this.http,
    this.baseUrl,
    (item) => this.state.update((items) => [...items, item]),
    () => this.refresh(),
  );

  readonly publicFigures = computed(() => [...this.state()].sort((a, b) => a.order - b.order));

  /** True while a write request for this id is in flight. */
  isPending(id: string): boolean {
    return this.pending.has(id);
  }

  constructor() {
    void this.refresh();
  }

  async refresh(): Promise<void> {
    const figures = await firstValueFrom(this.http.get<PublicFigure[]>(this.baseUrl));
    this.state.set(figures);
  }

  async create(input: PublicFigureCreateInput): Promise<PublicFigure> {
    const figure = await firstValueFrom(this.http.post<PublicFigure>(this.baseUrl, input));
    this.state.update((figures) => [...figures, figure]);
    return figure;
  }

  async saveTranslation(
    id: string,
    language: ContentLanguage,
    translation: PublicFigureTranslation,
    newSlug?: string,
  ): Promise<PublicFigure> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(
        this.http.put<PublicFigure>(`${this.baseUrl}/${id}/translations`, {
          language,
          translation,
          newSlug,
        }),
      ),
    );
    this.replace(updated);
    return updated;
  }

  async removeTranslation(id: string, language: ContentLanguage): Promise<PublicFigure> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(
        this.http.delete<PublicFigure>(`${this.baseUrl}/${id}/translations/${language}`),
      ),
    );
    this.replace(updated);
    return updated;
  }

  async updateSharedFields(
    id: string,
    sharedFields: PublicFigureSharedFields,
  ): Promise<PublicFigure> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(
        this.http.patch<PublicFigure>(`${this.baseUrl}/${id}/shared-fields`, { sharedFields }),
      ),
    );
    this.replace(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.pending.track(id, () =>
      firstValueFrom(this.http.delete<void>(`${this.baseUrl}/${id}`)),
    );
    this.state.update((figures) => figures.filter((figure) => figure.id !== id));
  }

  async publish(id: string): Promise<PublicFigure> {
    return this.setStatus(id, 'published');
  }

  async pause(id: string): Promise<PublicFigure> {
    return this.setStatus(id, 'paused');
  }

  async reorder(orderedIds: string[]): Promise<void> {
    await firstValueFrom(this.http.post(`${this.baseUrl}/reorder`, { orderedIds }));
    const orderById = new Map(orderedIds.map((id, index) => [id, index]));
    this.state.update((figures) =>
      figures.map((figure) => ({ ...figure, order: orderById.get(figure.id) ?? figure.order })),
    );
  }

  private async setStatus(id: string, status: PublicFigureStatus): Promise<PublicFigure> {
    const action = status === 'published' ? 'publish' : 'pause';
    const updated = await this.pending.track(id, () =>
      firstValueFrom(this.http.post<PublicFigure>(`${this.baseUrl}/${id}/${action}`, {})),
    );
    this.replace(updated);
    return updated;
  }

  private replace(updated: PublicFigure): void {
    this.state.update((figures) =>
      figures.map((figure) => (figure.id === updated.id ? updated : figure)),
    );
  }
}

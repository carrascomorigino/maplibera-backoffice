import { computed, signal } from '@angular/core';
import { FakeTrash } from '../../../shared/testing/fake-trash';
import { PublicFigure, PublicFigureStatus } from '../models/public-figure.model';
import { ContentLanguage } from '../../guide/models/content-language.model';
import {
  PublicFigureCreateInput,
  PublicFigureSharedFields,
} from '../services/public-figure.service';

let nextId = 0;

export function makePublicFigure(overrides: Partial<PublicFigure> = {}): PublicFigure {
  return {
    id: `id-${++nextId}`,
    slug: 'figure',
    group: 'activist',
    status: 'draft',
    order: 0,
    images: [{ url: 'https://example.com/logo.png' }],
    sourceUrl: 'https://example.com/interview',
    sourceDate: '2026-03-01',
    socialLinks: {},
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    translations: { en: { name: 'Figure', bio: '' } },
    ...overrides,
  };
}

/** Component-level test double for PublicFigureService — see FakeSectionService for rationale. */
export class FakePublicFigureService {
  readonly trash = new FakeTrash();
  refresh = vi.fn(async (): Promise<void> => undefined);

  /** Ids the test marks as having a write in flight; drives `isPending`. */
  readonly pendingIds = signal<ReadonlySet<string>>(new Set());
  isPending = (id: string): boolean => this.pendingIds().has(id);

  private readonly _figures = signal<PublicFigure[]>([]);

  readonly publicFigures = computed(() => [...this._figures()].sort((a, b) => a.order - b.order));

  seed(figures: PublicFigure[]): void {
    this._figures.set(figures);
  }

  create = vi.fn(async (input: PublicFigureCreateInput): Promise<PublicFigure> => {
    const { images, ...rest } = input.sharedFields;
    const figure = makePublicFigure({
      slug: input.slug,
      group: input.group,
      order: this._figures().length,
      translations: { [input.language]: input.translation },
      images: (images ?? []).map((image) => ({
        url: image.url ?? image.data ?? '',
        description: image.description,
      })),
      ...rest,
    });
    this._figures.update((figures) => [...figures, figure]);
    return figure;
  });

  saveTranslation = vi.fn(
    async (
      id: string,
      language: ContentLanguage,
      translation: PublicFigure['translations'][ContentLanguage],
      newSlug?: string,
    ): Promise<PublicFigure> => {
      const current = this._figures().find((o) => o.id === id);
      if (!current) {
        throw new Error(`Unknown publicFigure id: ${id}`);
      }
      const updated: PublicFigure = {
        ...current,
        slug: newSlug ?? current.slug,
        translations: { ...current.translations, [language]: translation },
        updatedAt: new Date().toISOString(),
      };
      this.replace(updated);
      return updated;
    },
  );

  removeTranslation = vi.fn(
    async (id: string, language: ContentLanguage): Promise<PublicFigure> => {
      const current = this._figures().find((o) => o.id === id);
      if (!current) {
        throw new Error(`Unknown publicFigure id: ${id}`);
      }
      const translations = { ...current.translations };
      delete translations[language];
      const updated: PublicFigure = {
        ...current,
        translations,
        updatedAt: new Date().toISOString(),
      };
      this.replace(updated);
      return updated;
    },
  );

  updateSharedFields = vi.fn(
    async (id: string, sharedFields: PublicFigureSharedFields): Promise<PublicFigure> => {
      const current = this._figures().find((o) => o.id === id);
      if (!current) {
        throw new Error(`Unknown publicFigure id: ${id}`);
      }
      const { images, ...rest } = sharedFields;
      const updated: PublicFigure = {
        ...current,
        images: (images ?? []).map((image) => ({
          url: image.url ?? image.data ?? '',
          description: image.description,
        })),
        ...rest,
        updatedAt: new Date().toISOString(),
      };
      this.replace(updated);
      return updated;
    },
  );

  delete = vi.fn(async (id: string): Promise<void> => {
    this._figures.update((figures) => figures.filter((o) => o.id !== id));
  });

  publish = vi.fn((id: string): Promise<PublicFigure> => this.setStatus(id, 'published'));
  pause = vi.fn((id: string): Promise<PublicFigure> => this.setStatus(id, 'paused'));

  reorder = vi.fn(async (orderedIds: string[]): Promise<void> => {
    const orderById = new Map(orderedIds.map((id, index) => [id, index]));
    this._figures.update((figures) =>
      figures.map((figure) => ({ ...figure, order: orderById.get(figure.id) ?? figure.order })),
    );
  });

  private async setStatus(id: string, status: PublicFigureStatus): Promise<PublicFigure> {
    const current = this._figures().find((o) => o.id === id);
    if (!current) {
      throw new Error(`Unknown publicFigure id: ${id}`);
    }
    const updated: PublicFigure = { ...current, status, updatedAt: new Date().toISOString() };
    this.replace(updated);
    return updated;
  }

  private replace(updated: PublicFigure): void {
    this._figures.update((figures) => figures.map((o) => (o.id === updated.id ? updated : o)));
  }
}

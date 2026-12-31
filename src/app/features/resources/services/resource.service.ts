import { GalleryImagePayload } from '../../../shared/models/gallery-image.model';
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { firstValueFrom } from 'rxjs';
import { PendingIds } from '../../../shared/utils/pending-ids';
import { TrashBin } from '../../../shared/utils/trash-bin';
import {
  AppTranslation,
  BookTranslation,
  BookType,
  GameTranslation,
  LanguageLinks,
  MultimediaTranslation,
  MultimediaType,
  NutritionTranslation,
  RecipeTranslation,
  RESOURCE_CATEGORIES,
  Resource,
  ResourceCategory,
  ResourceStatus,
  ResourceTranslation,
  VeganLabel,
} from '../models/resource.model';
import { ContentLanguage } from '../../guide/models/content-language.model';

interface VeganLabelFields {
  veganLabel?: VeganLabel;
  veganSourceUrl?: string;
}

export type ResourceCreateInput =
  | {
      category: 'nutrition';
      slug: string;
      sharedFields: VeganLabelFields & {
        sourceLinks: string[];
        pdfUrls: string[];
        images?: GalleryImagePayload[];
        videoUrl?: string;
      };
      language: ContentLanguage;
      translation: NutritionTranslation;
    }
  | {
      category: 'recipes';
      slug: string;
      sharedFields: VeganLabelFields & {
        preparationMinutes: number;
        images?: GalleryImagePayload[];
        videoUrl?: string;
      };
      language: ContentLanguage;
      translation: RecipeTranslation;
    }
  | {
      category: 'books';
      slug: string;
      sharedFields: VeganLabelFields & {
        bookType: BookType;
        externalUrls: LanguageLinks;
        images?: GalleryImagePayload[];
        videoUrl?: string;
      };
      language: ContentLanguage;
      translation: BookTranslation;
    }
  | {
      category: 'multimedia';
      slug: string;
      sharedFields: VeganLabelFields & {
        mediaType: MultimediaType;
        animated?: boolean;
        externalUrls: LanguageLinks;
        images?: GalleryImagePayload[];
        videoUrl?: string;
      };
      language: ContentLanguage;
      translation: MultimediaTranslation;
    }
  | {
      category: 'apps';
      slug: string;
      sharedFields: VeganLabelFields & {
        appStoreUrl?: string;
        playStoreUrl?: string;
        appLanguages: ContentLanguage[];
        images?: GalleryImagePayload[];
        videoUrl?: string;
      };
      language: ContentLanguage;
      translation: AppTranslation;
    }
  | {
      category: 'games';
      slug: string;
      sharedFields: VeganLabelFields & {
        externalUrls: LanguageLinks;
        platforms: string[];
        images?: GalleryImagePayload[];
        videoUrl?: string;
      };
      language: ContentLanguage;
      translation: GameTranslation;
    };

@Injectable({ providedIn: 'root' })
export class ResourceService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/resources`;

  private readonly pending = new PendingIds();

  private readonly state = signal<Resource[]>([]);

  /** Removed items. `delete` sends an item here; restoring one puts it back in the list. */
  readonly trash = new TrashBin<Resource>(
    this.http,
    this.baseUrl,
    (item) => this.state.update((items) => [...items, item]),
    () => this.refresh(),
  );

  private readonly categoryOrder = new Map(
    RESOURCE_CATEGORIES.map((category, index) => [category, index]),
  );

  readonly resources = computed(() =>
    [...this.state()].sort((a, b) => {
      const categoryDiff =
        (this.categoryOrder.get(a.category) ?? 0) - (this.categoryOrder.get(b.category) ?? 0);
      return categoryDiff !== 0 ? categoryDiff : a.order - b.order;
    }),
  );

  readonly resourcesByCategory = computed<Record<ResourceCategory, Resource[]>>(() => {
    const groups: Record<ResourceCategory, Resource[]> = {
      nutrition: [],
      books: [],
      multimedia: [],
      apps: [],
      games: [],
      recipes: [],
    };
    for (const resource of this.resources()) {
      // An unknown category (a newer backend) must not break the whole page.
      groups[resource.category]?.push(resource);
    }
    return groups;
  });

  /** True while a write request for this id is in flight. */
  isPending(id: string): boolean {
    return this.pending.has(id);
  }

  constructor() {
    void this.refresh();
  }

  async refresh(): Promise<void> {
    const resources = await firstValueFrom(this.http.get<Resource[]>(this.baseUrl));
    this.state.set(resources);
  }

  async create(input: ResourceCreateInput): Promise<Resource> {
    const resource = await firstValueFrom(this.http.post<Resource>(this.baseUrl, input));
    this.state.update((resources) => [...resources, resource]);
    return resource;
  }

  async saveTranslation(
    id: string,
    language: ContentLanguage,
    translation: ResourceTranslation,
    newSlug?: string,
  ): Promise<Resource> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(
        this.http.put<Resource>(`${this.baseUrl}/${id}/translations`, {
          language,
          translation,
          newSlug,
        }),
      ),
    );
    this.replace(updated);
    return updated;
  }

  async removeTranslation(id: string, language: ContentLanguage): Promise<Resource> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(this.http.delete<Resource>(`${this.baseUrl}/${id}/translations/${language}`)),
    );
    this.replace(updated);
    return updated;
  }

  async updateSharedFields(id: string, sharedFields: Record<string, unknown>): Promise<Resource> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(
        this.http.patch<Resource>(`${this.baseUrl}/${id}/shared-fields`, { sharedFields }),
      ),
    );
    this.replace(updated);
    return updated;
  }

  async reorder(category: ResourceCategory, orderedIds: string[]): Promise<void> {
    await firstValueFrom(this.http.post(`${this.baseUrl}/reorder`, { category, orderedIds }));
    const orderById = new Map(orderedIds.map((id, index) => [id, index]));
    this.state.update((resources) =>
      resources.map((resource) =>
        resource.category === category
          ? { ...resource, order: orderById.get(resource.id) ?? resource.order }
          : resource,
      ),
    );
  }

  async delete(id: string): Promise<void> {
    await this.pending.track(id, () =>
      firstValueFrom(this.http.delete<void>(`${this.baseUrl}/${id}`)),
    );
    this.state.update((resources) => resources.filter((resource) => resource.id !== id));
  }

  async publish(id: string): Promise<Resource> {
    return this.setStatus(id, 'published');
  }

  async pause(id: string): Promise<Resource> {
    return this.setStatus(id, 'paused');
  }

  private async setStatus(id: string, status: ResourceStatus): Promise<Resource> {
    const action = status === 'published' ? 'publish' : 'pause';
    const updated = await this.pending.track(id, () =>
      firstValueFrom(this.http.post<Resource>(`${this.baseUrl}/${id}/${action}`, {})),
    );
    this.replace(updated);
    return updated;
  }

  private replace(updated: Resource): void {
    this.state.update((resources) =>
      resources.map((resource) => (resource.id === updated.id ? updated : resource)),
    );
  }
}

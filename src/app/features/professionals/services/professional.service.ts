import { GalleryImagePayload } from '../../../shared/models/gallery-image.model';
import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../../../core/http/api-base-url.token';
import { firstValueFrom } from 'rxjs';
import { PendingIds } from '../../../shared/utils/pending-ids';
import { TrashBin } from '../../../shared/utils/trash-bin';
import {
  PROFESSIONAL_SPECIALTIES,
  Professional,
  ProfessionalContactLinks,
  ProfessionalScopeType,
  ProfessionalSpecialty,
  ProfessionalStatus,
  ProfessionalTranslation,
} from '../models/professional.model';
import { ContentLanguage } from '../../guide/models/content-language.model';

interface ProfessionalSharedFieldsBase {
  images: GalleryImagePayload[];
  videoUrl?: string;
  scopeType: ProfessionalScopeType;
  countryCode?: string;
  city?: string;
  contactLinks: ProfessionalContactLinks;
}

export type ProfessionalCreateInput =
  | {
      specialty: 'nutritionist';
      slug: string;
      sharedFields: ProfessionalSharedFieldsBase & {
        licenseNumber: string;
        dietarySpecialties: string[];
      };
      language: ContentLanguage;
      translation: ProfessionalTranslation;
    }
  | {
      specialty: 'doctor';
      slug: string;
      sharedFields: ProfessionalSharedFieldsBase & {
        medicalLicenseNumber: string;
        medicalSpecialty: string;
      };
      language: ContentLanguage;
      translation: ProfessionalTranslation;
    }
  | {
      specialty: 'dentist';
      slug: string;
      sharedFields: ProfessionalSharedFieldsBase & {
        licenseNumber: string;
        acceptsChildren: boolean;
      };
      language: ContentLanguage;
      translation: ProfessionalTranslation;
    }
  | {
      specialty: 'coach';
      slug: string;
      sharedFields: ProfessionalSharedFieldsBase & {
        certifications: string[];
        coachingAreas: string[];
      };
      language: ContentLanguage;
      translation: ProfessionalTranslation;
    };

@Injectable({ providedIn: 'root' })
export class ProfessionalService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${inject(API_BASE_URL)}/professionals`;

  private readonly pending = new PendingIds();

  private readonly state = signal<Professional[]>([]);

  /** Removed items. `delete` sends an item here; restoring one puts it back in the list. */
  readonly trash = new TrashBin<Professional>(
    this.http,
    this.baseUrl,
    (item) => this.state.update((items) => [...items, item]),
    () => this.refresh(),
  );

  private readonly specialtyOrder = new Map(
    PROFESSIONAL_SPECIALTIES.map((specialty, index) => [specialty, index]),
  );

  readonly professionals = computed(() =>
    [...this.state()].sort((a, b) => {
      const specialtyDiff =
        (this.specialtyOrder.get(a.specialty) ?? 0) - (this.specialtyOrder.get(b.specialty) ?? 0);
      return specialtyDiff !== 0 ? specialtyDiff : a.order - b.order;
    }),
  );

  readonly professionalsBySpecialty = computed<Record<ProfessionalSpecialty, Professional[]>>(
    () => {
      const groups: Record<ProfessionalSpecialty, Professional[]> = {
        nutritionist: [],
        doctor: [],
        dentist: [],
        coach: [],
      };
      for (const professional of this.professionals()) {
        groups[professional.specialty].push(professional);
      }
      return groups;
    },
  );

  /** True while a write request for this id is in flight. */
  isPending(id: string): boolean {
    return this.pending.has(id);
  }

  constructor() {
    void this.refresh();
  }

  async refresh(): Promise<void> {
    const professionals = await firstValueFrom(this.http.get<Professional[]>(this.baseUrl));
    this.state.set(professionals);
  }

  async create(input: ProfessionalCreateInput): Promise<Professional> {
    const professional = await firstValueFrom(this.http.post<Professional>(this.baseUrl, input));
    this.state.update((professionals) => [...professionals, professional]);
    return professional;
  }

  async saveTranslation(
    id: string,
    language: ContentLanguage,
    translation: ProfessionalTranslation,
    newSlug?: string,
  ): Promise<Professional> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(
        this.http.put<Professional>(`${this.baseUrl}/${id}/translations`, {
          language,
          translation,
          newSlug,
        }),
      ),
    );
    this.replace(updated);
    return updated;
  }

  async removeTranslation(id: string, language: ContentLanguage): Promise<Professional> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(
        this.http.delete<Professional>(`${this.baseUrl}/${id}/translations/${language}`),
      ),
    );
    this.replace(updated);
    return updated;
  }

  async updateSharedFields(
    id: string,
    sharedFields: Record<string, unknown>,
  ): Promise<Professional> {
    const updated = await this.pending.track(id, () =>
      firstValueFrom(
        this.http.patch<Professional>(`${this.baseUrl}/${id}/shared-fields`, { sharedFields }),
      ),
    );
    this.replace(updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.pending.track(id, () =>
      firstValueFrom(this.http.delete<void>(`${this.baseUrl}/${id}`)),
    );
    this.state.update((professionals) =>
      professionals.filter((professional) => professional.id !== id),
    );
  }

  async reorder(specialty: ProfessionalSpecialty, orderedIds: string[]): Promise<void> {
    await firstValueFrom(this.http.post(`${this.baseUrl}/reorder`, { specialty, orderedIds }));
    const orderById = new Map(orderedIds.map((id, index) => [id, index]));
    this.state.update((professionals) =>
      professionals.map((professional) =>
        professional.specialty === specialty
          ? { ...professional, order: orderById.get(professional.id) ?? professional.order }
          : professional,
      ),
    );
  }

  async publish(id: string): Promise<Professional> {
    return this.setStatus(id, 'published');
  }

  async pause(id: string): Promise<Professional> {
    return this.setStatus(id, 'paused');
  }

  private async setStatus(id: string, status: ProfessionalStatus): Promise<Professional> {
    const action = status === 'published' ? 'publish' : 'pause';
    const updated = await this.pending.track(id, () =>
      firstValueFrom(this.http.post<Professional>(`${this.baseUrl}/${id}/${action}`, {})),
    );
    this.replace(updated);
    return updated;
  }

  private replace(updated: Professional): void {
    this.state.update((professionals) =>
      professionals.map((professional) =>
        professional.id === updated.id ? updated : professional,
      ),
    );
  }
}

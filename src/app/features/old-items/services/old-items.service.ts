import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, Signal, computed, inject, linkedSignal, signal } from '@angular/core';
import { Translations } from '../../../core/i18n/models/language.model';
import { isOldHiddenItem } from '../../../shared/utils/hidden-since';
import { TODAY } from '../../../shared/utils/today';
import {
  ContentItem,
  DeletedForever,
  TrashStore,
  TrashedItem,
} from '../../../shared/utils/trash-bin';
import { SectionService } from '../../guide/services/section.service';
import { NewsItemService } from '../../news/services/news-item.service';
import { OrganizationService } from '../../organizations/services/organization.service';
import { ProfessionalService } from '../../professionals/services/professional.service';
import { PublicFigureService } from '../../public-figures/services/public-figure.service';
import { ResourceService } from '../../resources/services/resource.service';

interface ContentSource {
  label: (labels: Translations['dashboard']) => string;
  routerLink: string;
  items: Signal<readonly ContentItem[]>;
  service: {
    readonly trash: TrashStore;
    isPending(id: string): boolean;
    delete(id: string): Promise<void>;
    refresh(): Promise<void>;
  };
}

export interface OldItem {
  item: ContentItem | TrashedItem;
  inTrash: boolean;
  source: ContentSource;
}

/** The item could not go to the trash, so it is still as it was. */
export class NothingDeletedError extends Error {}

/**
 * Drafts, paused items and items in the trash that are close to the 6 months of the privacy policy,
 * in all content types, plus every deletion that did not finish. It only reads the lists of the six
 * content services, so an item leaves this list as soon as it is published or deleted anywhere.
 */
@Injectable({ providedIn: 'root' })
export class OldItemsService {
  private readonly today = inject(TODAY);
  private readonly sections = inject(SectionService);
  private readonly resources = inject(ResourceService);
  private readonly news = inject(NewsItemService);
  private readonly organizations = inject(OrganizationService);
  private readonly professionals = inject(ProfessionalService);
  private readonly publicFigures = inject(PublicFigureService);

  private readonly sources: readonly ContentSource[] = [
    {
      label: (labels) => labels.sectionsLabel,
      routerLink: '/guide/sections',
      items: this.sections.sections,
      service: this.sections,
    },
    {
      label: (labels) => labels.resourcesLabel,
      routerLink: '/resources',
      items: this.resources.resources,
      service: this.resources,
    },
    {
      label: (labels) => labels.newsLabel,
      routerLink: '/news',
      items: this.news.items,
      service: this.news,
    },
    {
      label: (labels) => labels.organizationsLabel,
      routerLink: '/organizations',
      items: this.organizations.organizations,
      service: this.organizations,
    },
    {
      label: (labels) => labels.professionalsLabel,
      routerLink: '/professionals',
      items: this.professionals.professionals,
      service: this.professionals,
    },
    {
      label: (labels) => labels.publicFiguresLabel,
      routerLink: '/public-figures',
      items: this.publicFigures.publicFigures,
      service: this.publicFigures,
    },
  ];

  private readonly _checkFailed = signal(false);
  private readonly _checking = signal(false);
  readonly checking = this._checking.asReadonly();
  /** Deletions that run now. */
  private readonly deletions = signal(0);

  /** True when a list could not be read, so `items` can miss something. */
  readonly checkFailed = this._checkFailed.asReadonly();

  private readonly found = computed<readonly OldItem[]>(() => {
    const today = this.today();
    return this.sources.flatMap((source) => [
      ...source
        .items()
        .filter((item) => isOldHiddenItem(item, today))
        .map((item) => ({ item, inTrash: false, source })),
      ...source.service.trash
        .items()
        .filter((item) => item.deletionStartedAt || isOldHiddenItem(item, today))
        .map((item) => ({ item, inTrash: true, source })),
    ]);
  });

  /**
   * Stands still while a deletion runs. A live item is in no list between its move to the trash and
   * the end: without this its row, the focus and the banner would go away too early.
   */
  readonly items = linkedSignal<{ found: readonly OldItem[]; busy: boolean }, readonly OldItem[]>({
    source: () => ({ found: this.found(), busy: this.deletions() > 0 }),
    computation: ({ found, busy }, previous) => (busy && previous ? previous.value : found),
  }).asReadonly();

  /** Reads every list again. The services hide a failed first load, so it must not count here. */
  async check(): Promise<void> {
    this._checking.set(true);
    const results = await Promise.allSettled(
      this.sources.flatMap(({ service }) => [service.refresh(), service.trash.load()]),
    );
    this._checkFailed.set(results.some(({ status }) => status === 'rejected'));
    this._checking.set(false);
  }

  isPending({ item, source }: OldItem): boolean {
    return source.service.isPending(item.id) || source.service.trash.isPending(item.id);
  }

  /**
   * The server deletes only from the trash, so a live item goes there first. If the second step
   * fails, the item stays in this list: the trash does not start its 6 months again.
   */
  async deleteForever({ item, inTrash, source }: OldItem): Promise<DeletedForever> {
    this.deletions.update((count) => count + 1);
    try {
      if (!inTrash) {
        await this.moveToTrash(item.id, source);
      }
      return await source.service.trash.deleteForever(item.id);
    } catch (error) {
      if (!(error instanceof NothingDeletedError)) {
        // If the trash cannot be read now, the item is in no list: `checkFailed` must say so.
        await this.check();
      }
      throw error;
    } finally {
      this.deletions.update((count) => count - 1);
    }
  }

  private async moveToTrash(id: string, { service }: ContentSource): Promise<void> {
    try {
      await service.delete(id);
    } catch (error) {
      if (error instanceof HttpErrorResponse && error.status === 404) {
        // Removed in another tab: the lists here are out of date.
        await this.check();
      }
      throw new NothingDeletedError('Not moved to the trash', { cause: error });
    }
  }
}

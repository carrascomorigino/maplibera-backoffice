import { GalleryImage } from '../../../shared/models/gallery-image.model';
import { ContentLanguage } from '../../guide/models/content-language.model';

export type PublicFigureGroup = 'creator' | 'streamer' | 'celebrity' | 'athlete' | 'activist';
export type PublicFigureStatus = 'draft' | 'published' | 'paused';

export interface PublicFigureSocialLinks {
  website?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
  twitch?: string;
}

export interface PublicFigureTranslation {
  name: string;
  bio: string;
}

export interface PublicFigure {
  /** Stable backend identifier — unlike slug, this never changes on rename. */
  id: string;
  slug: string;
  group: PublicFigureGroup;
  status: PublicFigureStatus;
  order: number;
  images?: GalleryImage[];
  videoUrl?: string;
  /** ISO 3166-1 alpha-2 code. */
  countryCode?: string;
  /** Public proof that the person is vegan for the animals. A plant-based diet is not enough. */
  sourceUrl: string;
  /** Day of that source, `YYYY-MM-DD`. People change, so an editor must see how old it is. */
  sourceDate: string;
  socialLinks: PublicFigureSocialLinks;
  createdAt: string;
  updatedAt: string;
  /** Since when it is paused. Absent on items paused before the backend wrote this date. */
  pausedAt?: string;
  translations: Partial<Record<ContentLanguage, PublicFigureTranslation>>;
  /** Maps a language that needs re-syncing to the language it should translate from. */
  staleLanguages?: Partial<Record<ContentLanguage, ContentLanguage>>;
}

export const PUBLIC_FIGURE_GROUPS: readonly PublicFigureGroup[] = [
  'creator',
  'streamer',
  'celebrity',
  'athlete',
  'activist',
];

export const PUBLIC_FIGURE_STATUSES: readonly PublicFigureStatus[] = [
  'draft',
  'published',
  'paused',
];

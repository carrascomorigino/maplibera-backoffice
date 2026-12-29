import { GalleryImage } from '../../../shared/models/gallery-image.model';
import { ContentLanguage } from '../../guide/models/content-language.model';

export type ResourceCategory = 'nutrition' | 'recipes' | 'multimedia' | 'apps' | 'games';
export type ResourceStatus = 'draft' | 'published' | 'paused';
export type MultimediaType = 'documentary' | 'movie' | 'series' | 'cartoon' | 'book' | 'podcast';

interface ResourceBase {
  /** Stable backend identifier — unlike slug, this never changes on rename. */
  id: string;
  slug: string;
  category: ResourceCategory;
  status: ResourceStatus;
  order: number;
  createdAt: string;
  updatedAt: string;
  /** Since when it is paused. Absent on items paused before the backend wrote this date. */
  pausedAt?: string;
  staleLanguages?: Partial<Record<ContentLanguage, ContentLanguage>>;
}

export interface NutritionTranslation {
  title: string;
  shortDescription: string;
}

export interface NutritionResource extends ResourceBase {
  category: 'nutrition';
  sourceLinks: string[];
  pdfUrls: string[];
  /** Absent on documents saved before the multi-image gallery was introduced. */
  images?: GalleryImage[];
  videoUrl?: string;
  translations: Partial<Record<ContentLanguage, NutritionTranslation>>;
}

export interface RecipeTranslation {
  title: string;
  shortDescription: string;
  ingredients: string[];
  steps: string[];
}

export interface RecipeResource extends ResourceBase {
  category: 'recipes';
  preparationMinutes: number;
  /** Absent on documents saved before the multi-image gallery was introduced. */
  images?: GalleryImage[];
  videoUrl?: string;
  translations: Partial<Record<ContentLanguage, RecipeTranslation>>;
}

export interface MultimediaTranslation {
  title: string;
  shortDescription: string;
}

export interface MultimediaResource extends ResourceBase {
  category: 'multimedia';
  mediaType: MultimediaType;
  externalUrl: string;
  /** Absent on documents saved before the multi-image gallery was introduced. */
  images?: GalleryImage[];
  /** Trailer or preview. */
  videoUrl?: string;
  translations: Partial<Record<ContentLanguage, MultimediaTranslation>>;
}

export interface AppTranslation {
  title: string;
  shortDescription: string;
}

export interface AppResource extends ResourceBase {
  category: 'apps';
  appStoreUrl?: string;
  playStoreUrl?: string;
  /** Absent on documents saved before the multi-image gallery was introduced. */
  images?: GalleryImage[];
  videoUrl?: string;
  translations: Partial<Record<ContentLanguage, AppTranslation>>;
}

export interface GameTranslation {
  title: string;
  shortDescription: string;
}

export interface GameResource extends ResourceBase {
  category: 'games';
  /** Page where people can get or play the game today. */
  externalUrl: string;
  platforms: string[];
  images?: GalleryImage[];
  /** Trailer or gameplay. */
  videoUrl?: string;
  translations: Partial<Record<ContentLanguage, GameTranslation>>;
}

export type Resource =
  NutritionResource | RecipeResource | MultimediaResource | AppResource | GameResource;

export type ResourceTranslation =
  | NutritionTranslation
  | RecipeTranslation
  | MultimediaTranslation
  | AppTranslation
  | GameTranslation;

export const RESOURCE_CATEGORIES: readonly ResourceCategory[] = [
  'nutrition',
  'recipes',
  'multimedia',
  'apps',
  'games',
];

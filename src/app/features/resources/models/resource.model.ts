import { GalleryImage } from '../../../shared/models/gallery-image.model';
import { ContentLanguage } from '../../guide/models/content-language.model';

/** `recipes` is legacy: a recipe is now a `multimedia` item of type `recipe`. Old ones can still be edited. */
export type ResourceCategory = 'nutrition' | 'books' | 'multimedia' | 'apps' | 'games' | 'recipes';
export type ResourceStatus = 'draft' | 'published' | 'paused';
/** `book` is legacy: printed books are now the category `books`. `cartoon` is legacy too: it is now a film, a
 * short or a series that is `animated`. */
export type MultimediaType =
  | 'documentary'
  | 'movie'
  | 'short'
  | 'series'
  | 'podcast'
  | 'recipe'
  | 'ebook'
  | 'cartoon'
  | 'book';
export type BookType = 'ethics' | 'guide' | 'recipes' | 'health' | 'children' | 'stories';
/** `vegan`: it presents itself as vegan or is made for vegans. `vegan-friendly`: it only touches the
 * subject, or is useful to a vegan. */
export type VeganLabel = 'vegan' | 'vegan-friendly';

/** The link of each language. A language with no link does not show the item. */
export type LanguageLinks = Partial<Record<ContentLanguage, string>>;

/** For the categories whose content is behind one link. */
interface LinkFields {
  /** For phones with an old app. The backend writes it from `externalUrls`. */
  externalUrl: string;
  /** Absent when nobody has said yet which languages it has. */
  externalUrls?: LanguageLinks;
}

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
  /** Absent when nobody has decided yet. */
  veganLabel?: VeganLabel;
  /** The page that shows why it has that label. */
  veganSourceUrl?: string;
  /** The app warns the reader before the item is open. The description says why. */
  sensitiveContent?: boolean;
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

export interface BookTranslation {
  title: string;
  shortDescription: string;
}

export interface BookResource extends ResourceBase, LinkFields {
  category: 'books';
  bookType: BookType;
  images?: GalleryImage[];
  videoUrl?: string;
  translations: Partial<Record<ContentLanguage, BookTranslation>>;
}

export interface MultimediaTranslation {
  title: string;
  shortDescription: string;
}

export interface MultimediaResource extends ResourceBase, LinkFields {
  category: 'multimedia';
  mediaType: MultimediaType;
  /** A film, short or series made with drawings, computer images or puppets. */
  animated?: boolean;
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
  /** The languages of the app itself. Absent when nobody has said yet. */
  appLanguages?: ContentLanguage[];
  /** Absent on documents saved before the multi-image gallery was introduced. */
  images?: GalleryImage[];
  videoUrl?: string;
  translations: Partial<Record<ContentLanguage, AppTranslation>>;
}

export interface GameTranslation {
  title: string;
  shortDescription: string;
}

export interface GameResource extends ResourceBase, LinkFields {
  category: 'games';
  platforms: string[];
  images?: GalleryImage[];
  /** Trailer or gameplay. */
  videoUrl?: string;
  translations: Partial<Record<ContentLanguage, GameTranslation>>;
}

export type Resource =
  | NutritionResource
  | RecipeResource
  | BookResource
  | MultimediaResource
  | AppResource
  | GameResource;

export type ResourceTranslation =
  | NutritionTranslation
  | RecipeTranslation
  | BookTranslation
  | MultimediaTranslation
  | AppTranslation
  | GameTranslation;

export const RESOURCE_CATEGORIES: readonly ResourceCategory[] = [
  'nutrition',
  'books',
  'multimedia',
  'apps',
  'games',
  'recipes',
];

/** The categories that new items can have. */
export const CURRENT_CATEGORIES: readonly ResourceCategory[] = RESOURCE_CATEGORIES.filter(
  (category) => category !== 'recipes',
);

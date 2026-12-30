import { ContentLanguage } from '../../features/guide/models/content-language.model';

export interface GalleryCaptions {
  /**
   * The caption from before captions had languages. Without `descriptions` it is the Spanish text.
   * Older app versions read only this one, so it stays filled.
   */
  description?: string;
  descriptions?: Partial<Record<ContentLanguage, string>>;
}

export interface GalleryCredit {
  /** Who made it and its license. The same text in every language. */
  credit?: string;
  /** The page of the license. */
  creditUrl?: string;
}

/** An image as the backend stores it. */
export interface GalleryImage extends GalleryCaptions, GalleryCredit {
  url: string;
}

/** An image as the backend accepts it: an existing `url`, or an upload in `data`. */
export interface GalleryImagePayload extends GalleryCaptions, GalleryCredit {
  url?: string;
  data?: string;
}

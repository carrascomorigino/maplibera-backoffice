import { ContentLanguage } from '../../features/guide/models/content-language.model';

export interface GalleryCaptions {
  /**
   * The caption from before captions had languages. Without `descriptions` it is the Spanish text.
   * Older app versions read only this one, so it stays filled.
   */
  description?: string;
  descriptions?: Partial<Record<ContentLanguage, string>>;
}

/** An image as the backend stores it. */
export interface GalleryImage extends GalleryCaptions {
  url: string;
}

/** An image as the backend accepts it: an existing `url`, or an upload in `data`. */
export interface GalleryImagePayload extends GalleryCaptions {
  url?: string;
  data?: string;
}

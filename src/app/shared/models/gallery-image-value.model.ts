import { GalleryCredit, GalleryImage } from './gallery-image.model';
import { ImageValue } from './image-value.model';

export interface GalleryImageValue extends GalleryCredit {
  image?: ImageValue;
  /** The caption in the language of the form. */
  description?: string;
  /** The image as it is stored, so a save keeps the captions of the other languages. */
  saved?: GalleryImage;
}

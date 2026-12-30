import {
  CONTENT_LANGUAGES,
  ContentLanguage,
} from '../../features/guide/models/content-language.model';
import { GalleryCaptions, GalleryImage, GalleryImagePayload } from '../models/gallery-image.model';
import { GalleryImageValue } from '../models/gallery-image-value.model';
import { ImageValue } from '../models/image-value.model';
import { resolveImagePayload } from './image-payload';

/** The caption of each language. A caption from before the languages counts as Spanish. */
function captionsByLanguage(captions: GalleryCaptions): Partial<Record<ContentLanguage, string>> {
  return captions.descriptions ?? (captions.description ? { es: captions.description } : {});
}

/** The caption to show when a language has none: the Spanish one, or any other. */
export function fallbackCaption(captions: GalleryCaptions): string | undefined {
  const byLanguage = captionsByLanguage(captions);
  return CONTENT_LANGUAGES.map((language) => byLanguage[language]).find(Boolean);
}

/** The stored image, only while the row still shows it: captions of another picture do not fit. */
export function savedImageOf(row: GalleryImageValue): GalleryImage | undefined {
  const { image, saved } = row;
  return image?.kind === 'url' && image.url === saved?.url ? saved : undefined;
}

export function toGalleryValues(
  images: GalleryImage[] | undefined,
  language: ContentLanguage,
): GalleryImageValue[] {
  return (images ?? []).map((image) => ({
    image: { kind: 'url', url: image.url },
    description: captionsByLanguage(image)[language],
    credit: image.credit,
    creditUrl: image.creditUrl,
    saved: image,
  }));
}

/** What a form sends: its own captions in `language`, and the stored ones of the other languages. */
export function toGalleryPayload(
  rows: GalleryImageValue[],
  language: ContentLanguage,
): Promise<GalleryImagePayload[]> {
  return Promise.all(
    rows
      .filter((row): row is GalleryImageValue & { image: ImageValue } => row.image !== undefined)
      .map(async (row) => {
        const descriptions = { ...captionsByLanguage(savedImageOf(row) ?? {}) };
        const caption = row.description?.trim();
        if (caption) {
          descriptions[language] = caption;
        } else {
          delete descriptions[language];
        }
        const description = fallbackCaption({ descriptions });
        return {
          ...(await resolveImagePayload(row.image)),
          description,
          descriptions: description ? descriptions : undefined,
          // Only what the form holds, never the stored credit: an editor must be able to clear it.
          credit: row.credit?.trim() || undefined,
          creditUrl: row.creditUrl?.trim() || undefined,
        };
      }),
  );
}

import { fallbackCaption, toGalleryPayload, toGalleryValues } from './gallery-captions';

const url = 'https://example.com/pig.jpg';
const image = { kind: 'url', url } as const;

describe('toGalleryValues', () => {
  it('gives the caption of the language, and none when it is not translated', () => {
    const images = [
      { url, description: 'Un cerdo', descriptions: { es: 'Un cerdo', en: 'A pig' } },
    ];

    expect(toGalleryValues(images, 'en')[0].description).toBe('A pig');
    expect(toGalleryValues(images, 'fr')[0].description).toBeUndefined();
  });

  it('takes a caption from before the languages as Spanish', () => {
    expect(toGalleryValues([{ url, description: 'Un cerdo' }], 'es')[0].description).toBe(
      'Un cerdo',
    );
    expect(
      toGalleryValues([{ url, description: 'Un cerdo' }], 'en')[0].description,
    ).toBeUndefined();
  });

  it('gives no rows without images', () => {
    expect(toGalleryValues(undefined, 'es')).toEqual([]);
  });
});

describe('toGalleryPayload', () => {
  it('adds a language and keeps the others, also a caption from before the languages', async () => {
    const saved = { url, description: 'Un cerdo' };

    expect(await toGalleryPayload([{ image, description: ' A pig ', saved }], 'en')).toEqual([
      { url, description: 'Un cerdo', descriptions: { es: 'Un cerdo', en: 'A pig' } },
    ]);
  });

  it('keeps the other languages when the form has no caption', async () => {
    const saved = { url, description: 'Un cerdo', descriptions: { es: 'Un cerdo', en: 'A pig' } };

    expect(await toGalleryPayload([{ image, saved }], 'fr')).toEqual([saved]);
    expect(await toGalleryPayload([{ image, description: '', saved }], 'es')).toEqual([
      { url, description: 'A pig', descriptions: { en: 'A pig' } },
    ]);
  });

  it('drops the old captions when the row has another picture', async () => {
    const saved = { url: 'https://example.com/cow.jpg', description: 'Una vaca' };

    expect(await toGalleryPayload([{ image, description: 'A pig', saved }], 'en')).toEqual([
      { url, description: 'A pig', descriptions: { en: 'A pig' } },
    ]);
  });

  it('sends no caption fields without captions, and skips rows without an image', async () => {
    expect(await toGalleryPayload([{ image }, { description: 'no image' }], 'es')).toEqual([
      { url },
    ]);
  });
});

describe('credit', () => {
  const saved = { url, credit: 'Ana, CC BY 4.0', creditUrl: 'https://example.com/license' };

  it('is the same in every language, and a save keeps it', async () => {
    const rows = toGalleryValues([saved], 'fr');

    expect(rows[0]).toMatchObject({ credit: saved.credit, creditUrl: saved.creditUrl });
    expect(await toGalleryPayload(rows, 'fr')).toEqual([saved]);
  });

  it('goes away when the editor clears it', async () => {
    expect(await toGalleryPayload([{ image, credit: ' ', creditUrl: '', saved }], 'es')).toEqual([
      { url },
    ]);
  });
});

describe('fallbackCaption', () => {
  it('prefers Spanish, then any language', () => {
    expect(fallbackCaption({ descriptions: { en: 'A pig', es: 'Un cerdo' } })).toBe('Un cerdo');
    expect(fallbackCaption({ descriptions: { en: 'A pig' } })).toBe('A pig');
    expect(fallbackCaption({})).toBeUndefined();
  });
});

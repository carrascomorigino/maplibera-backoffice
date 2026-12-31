import { Resource } from '../models/resource.model';
import { shownLanguages, startingLanguages, startingLinks } from './shown-languages';

const text = { title: 'T', shortDescription: 'S' };
const link = 'https://example.com';
const resource = (fields: object) =>
  ({ translations: { es: text, en: text }, ...fields }) as unknown as Resource;

describe('shownLanguages', () => {
  it('needs a text and a link', () => {
    const book = { category: 'books', externalUrl: link };
    expect(shownLanguages(resource({ ...book, externalUrls: { es: link, fr: link } }))).toEqual([
      'es',
    ]);
    expect(shownLanguages(resource(book))).toEqual(['es', 'en']);
  });

  it('needs a text and the language of the app', () => {
    expect(shownLanguages(resource({ category: 'apps', appLanguages: ['en'] }))).toEqual(['en']);
    expect(shownLanguages(resource({ category: 'apps' }))).toEqual(['es', 'en']);
  });

  it('needs only a text for nutrition', () => {
    expect(shownLanguages(resource({ category: 'nutrition', sourceLinks: [] }))).toEqual([
      'es',
      'en',
    ]);
  });
});

describe('the start values of the form', () => {
  it('an item from before the languages stays where it shows now', () => {
    expect(startingLinks(resource({ category: 'games', externalUrl: link }), 'es')).toEqual({
      es: link,
      en: link,
    });
    expect(startingLanguages(resource({ category: 'apps' }), 'es')).toEqual(['es', 'en']);
  });

  it('a new translation shows too, until an editor says something else', () => {
    const onlySpanish = { translations: { es: text } };
    const game = resource({ category: 'games', externalUrl: link, ...onlySpanish });
    expect(startingLinks(game, 'en')).toEqual({ es: link, en: link });
    expect(startingLanguages(resource({ category: 'apps', ...onlySpanish }), 'en')).toEqual([
      'es',
      'en',
    ]);
  });

  it('what an editor said stays', () => {
    expect(
      startingLinks(
        resource({ category: 'games', externalUrl: link, externalUrls: { en: link } }),
        'es',
      ),
    ).toEqual({ en: link });
    expect(startingLanguages(resource({ category: 'apps', appLanguages: ['es'] }), 'es')).toEqual([
      'es',
    ]);
  });
});

import { ContentLanguage, CONTENT_LANGUAGES } from '../../guide/models/content-language.model';
import { LanguageLinks, Resource } from '../models/resource.model';

const linksOf = (resource: Resource): LanguageLinks | undefined =>
  'externalUrls' in resource ? resource.externalUrls : undefined;
const appLanguagesOf = (resource: Resource): ContentLanguage[] | undefined =>
  'appLanguages' in resource ? resource.appLanguages : undefined;

const textLanguages = (resource: Resource): ContentLanguage[] =>
  CONTENT_LANGUAGES.filter((language) => resource.translations[language]);

/** Where the phone app shows a resource. The same rule as `shownLanguages` in the backend. */
export function shownLanguages(resource: Resource): ContentLanguage[] {
  const links = linksOf(resource);
  const appLanguages = appLanguagesOf(resource);
  return textLanguages(resource).filter(
    (language) =>
      (!links || !!links[language]) && (!appLanguages || appLanguages.includes(language)),
  );
}

/** The languages of an item that nobody has decided on yet: the ones that show it now, and the one of the open form. */
const undecidedLanguages = (resource: Resource, target: ContentLanguage): ContentLanguage[] =>
  CONTENT_LANGUAGES.filter((language) => resource.translations[language] || language === target);

/** For the form. An item from before the languages has one link: it keeps it in each language that shows it now, and a new
 * translation gets it too. */
export function startingLinks(resource: Resource, target: ContentLanguage): LanguageLinks {
  const link = 'externalUrl' in resource ? resource.externalUrl : undefined;
  const languages = link ? undecidedLanguages(resource, target) : [];
  return (
    linksOf(resource) ?? Object.fromEntries(languages.map((language) => [language, link as string]))
  );
}

/** For the form of an app, as `startingLinks`. */
export function startingLanguages(resource: Resource, target: ContentLanguage): ContentLanguage[] {
  return appLanguagesOf(resource) ?? undecidedLanguages(resource, target);
}

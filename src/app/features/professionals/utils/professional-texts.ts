import { CONTENT_LANGUAGES, ContentLanguage } from '../../guide/models/content-language.model';
import {
  Professional,
  ProfessionalSpecialty,
  ProfessionalTranslation,
} from '../models/professional.model';

export type ProfessionalTextKey =
  'dietarySpecialties' | 'medicalSpecialty' | 'certifications' | 'coachingAreas';

export type ProfessionalTexts = Pick<ProfessionalTranslation, ProfessionalTextKey>;

/** The fields of each specialty that are text, so they have one value per language. */
export const TEXT_KEYS: Record<ProfessionalSpecialty, readonly ProfessionalTextKey[]> = {
  nutritionist: ['dietarySpecialties'],
  doctor: ['medicalSpecialty'],
  dentist: [],
  coach: ['certifications', 'coachingAreas'],
};

export type TextValue = string | string[];

export const isFilled = (value: TextValue | undefined): value is TextValue => !!value?.length;

/** The value without a language, from before these texts had one. */
export function storedText(
  professional: Professional,
  key: ProfessionalTextKey,
): TextValue | undefined {
  return (professional as Partial<Record<ProfessionalTextKey, TextValue>>)[key];
}

/**
 * The language of the value without a language: Spanish, unless the professional is not in Spanish.
 * Then it is the copy of the language that was saved last.
 */
function isStoredTextIn(professional: Professional, language: ContentLanguage): boolean {
  return language === 'es' ? !!professional.translations.es : !professional.translations.es;
}

/** The text of a language that the professional already has. */
export function textIn(
  professional: Professional,
  key: ProfessionalTextKey,
  language: ContentLanguage,
): TextValue | undefined {
  const translation = professional.translations[language];
  if (!translation) {
    return undefined;
  }
  return (
    translation[key] ??
    (isStoredTextIn(professional, language) ? storedText(professional, key) : undefined)
  );
}

/** What the app shows when `language` has no text of its own. */
export function otherText(
  professional: Professional,
  key: ProfessionalTextKey,
  language: ContentLanguage,
): string | undefined {
  // The order of the app: the language this one must be translated from, then Spanish, then any.
  const staleSource = professional.staleLanguages?.[language];
  const value = [...(staleSource ? [staleSource] : []), ...CONTENT_LANGUAGES]
    .filter((other) => other !== language)
    .map((other) => textIn(professional, key, other))
    .find(isFilled);
  return Array.isArray(value) ? value.join(', ') : value;
}

/** The filled texts of a language, to translate from. */
export function textsToTranslate(
  professional: Professional,
  language: ContentLanguage,
): ProfessionalTexts {
  return Object.fromEntries(
    TEXT_KEYS[professional.specialty]
      .map((key) => [key, textIn(professional, key, language)] as const)
      .filter(([, value]) => isFilled(value)),
  );
}

/**
 * The text to save in the translation. Undefined when the user did not touch it: an own value would
 * count as a change of the translation, and mark the other languages as out of date.
 */
export function textToSave(
  professional: Professional | undefined,
  key: ProfessionalTextKey,
  language: ContentLanguage,
  value: TextValue | undefined,
): TextValue | undefined {
  const own = professional?.translations[language]?.[key];
  if (own === undefined) {
    const shown = professional && textIn(professional, key, language);
    const isSame = JSON.stringify(shown) === JSON.stringify(value);
    return isSame || (!isFilled(shown) && !isFilled(value)) ? undefined : value;
  }
  // The backend takes an empty list, but not an empty text.
  return value === '' ? undefined : value;
}

/** True when a save in `language` must also renew the value without a language. */
export function updatesStoredText(
  professional: Professional | undefined,
  language: ContentLanguage,
): boolean {
  return language === 'es' || !professional?.translations.es;
}

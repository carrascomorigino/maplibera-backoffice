export interface TitledItem {
  slug: string;
  translations: Partial<Record<string, { title?: string; name?: string }>>;
}

/** The title or name in `language`, else in any language, else the slug. */
export function itemTitle(item: TitledItem, language: string): string {
  const translation = item.translations[language] ?? Object.values(item.translations)[0];
  return translation?.title ?? translation?.name ?? item.slug;
}

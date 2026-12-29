import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ContentLanguage } from '../../features/guide/models/content-language.model';
import { AUTO_TRANSLATE_ENABLED } from './auto-translate-enabled.token';

@Injectable({ providedIn: 'root' })
export class TranslationSuggestionService {
  private readonly http = inject(HttpClient);

  /** The forms then start a new language with the source text, and suggest nothing. */
  readonly disabled = !inject(AUTO_TRANSLATE_ENABLED);

  async suggest(
    source: { language: ContentLanguage; fields: Record<string, unknown> },
    targetLanguage: ContentLanguage,
  ): Promise<Record<string, unknown>> {
    if (this.disabled) {
      throw new Error('Automatic translation is turned off');
    }
    return firstValueFrom(
      this.http.post<Record<string, unknown>>('/api/translate', {
        sourceLanguage: source.language,
        targetLanguage,
        fields: source.fields,
      }),
    );
  }
}

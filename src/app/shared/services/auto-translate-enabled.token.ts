import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Whether the forms may send texts to Gemini. The server has its own switch: `AUTO_TRANSLATE`. */
export const AUTO_TRANSLATE_ENABLED = new InjectionToken<boolean>('AUTO_TRANSLATE_ENABLED', {
  providedIn: 'root',
  factory: () => environment.autoTranslate,
});

import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  Resource,
  ResourceCategory,
  ResourceTranslation,
  VeganLabel,
} from '../../models/resource.model';
import {
  ContentLanguage,
  CONTENT_LANGUAGE_LABELS,
} from '../../../guide/models/content-language.model';
import { ResourceCreateInput, ResourceService } from '../../services/resource.service';
import { TranslationSuggestionService } from '../../../../shared/services/translation-suggestion.service';
import { StaleTranslationSuggestionCache } from '../../../../shared/services/stale-translation-suggestion-cache.service';
import { NutritionFieldsForm } from '../category-fields/nutrition-fields-form/nutrition-fields-form';
import { RecipeFieldsForm } from '../category-fields/recipe-fields-form/recipe-fields-form';
import { BookFieldsForm } from '../category-fields/book-fields-form/book-fields-form';
import { MultimediaFieldsForm } from '../category-fields/multimedia-fields-form/multimedia-fields-form';
import { AppFieldsForm } from '../category-fields/app-fields-form/app-fields-form';
import { GameFieldsForm } from '../category-fields/game-fields-form/game-fields-form';
import { ImageGalleryInput } from '../../../../shared/components/image-gallery-input/image-gallery-input';
import { GalleryImageValue } from '../../../../shared/models/gallery-image-value.model';
import { toGalleryPayload, toGalleryValues } from '../../../../shared/utils/gallery-captions';
import { slugify } from '../../../../shared/utils/slugify';
import { SLUG_PATTERN, URL_PATTERN } from '../../../../shared/utils/patterns';
import { GALLERY_IMAGE_DESCRIPTION_MAX_LENGTH } from '../../../../shared/utils/gallery-limits';
import { SHORT_DESCRIPTION_MAX_LENGTH, TITLE_MAX_LENGTH } from '../../utils/field-limits';
import { startingLanguages, startingLinks } from '../../utils/shown-languages';
import { categoryLabel } from '../../utils/category-labels';
import { BusyOverlay } from '../../../../shared/components/busy-overlay/busy-overlay';
import { SelectEscapeDirective } from '../../../../shared/directives/select-escape.directive';
import { LanguageService } from '../../../../core/i18n/language.service';

/** Category-scoped shared (non-translated) field keys living inside `categoryFields`. Images and
 * videoUrl are category-agnostic and live directly on the drawer's main form group instead. */
const SHARED_FIELD_KEYS: Record<ResourceCategory, readonly string[]> = {
  nutrition: ['sourceLinks', 'pdfUrls'],
  recipes: ['preparationMinutes'],
  books: ['bookType', 'externalUrls'],
  multimedia: ['mediaType', 'animated', 'externalUrls'],
  apps: ['appStoreUrl', 'playStoreUrl', 'appLanguages'],
  games: ['externalUrls', 'platforms'],
};

const TRANSLATED_FIELD_KEYS: Record<ResourceCategory, readonly string[]> = {
  nutrition: [],
  recipes: ['ingredients', 'steps'],
  books: [],
  multimedia: [],
  apps: [],
  games: [],
};

const DEFAULT_CATEGORY_FIELDS: Record<ResourceCategory, Record<string, unknown>> = {
  nutrition: { sourceLinks: [], pdfUrls: [] },
  recipes: { preparationMinutes: 0, ingredients: [], steps: [] },
  books: { bookType: 'ethics', externalUrls: {} },
  multimedia: { mediaType: 'documentary', animated: false, externalUrls: {} },
  apps: { appStoreUrl: '', playStoreUrl: '', appLanguages: [] },
  games: { externalUrls: {}, platforms: [] },
};

@Component({
  selector: 'app-resource-form-drawer',
  imports: [
    BusyOverlay,
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    SelectEscapeDirective,
    ImageGalleryInput,
    NutritionFieldsForm,
    RecipeFieldsForm,
    BookFieldsForm,
    MultimediaFieldsForm,
    AppFieldsForm,
    GameFieldsForm,
  ],
  templateUrl: './resource-form-drawer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative block h-full',
    '[attr.aria-busy]': 'saving()',
  },
})
export class ResourceFormDrawer {
  private readonly resourceService = inject(ResourceService);
  private readonly translationSuggestionService = inject(TranslationSuggestionService);
  private readonly staleSuggestionCache = inject(StaleTranslationSuggestionCache);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly language = inject(LanguageService);
  protected readonly contentLanguageLabels = CONTENT_LANGUAGE_LABELS;
  protected readonly titleMaxLength = TITLE_MAX_LENGTH;
  protected readonly shortDescriptionMaxLength = SHORT_DESCRIPTION_MAX_LENGTH;
  protected readonly galleryDescriptionMaxLength = GALLERY_IMAGE_DESCRIPTION_MAX_LENGTH;

  readonly resource = input<Resource | undefined>(undefined);
  readonly category = input.required<ResourceCategory>();
  readonly targetLanguage = input.required<ContentLanguage>();
  readonly sourceLanguage = input<ContentLanguage | undefined>(undefined);
  readonly staleSourceLanguage = input<ContentLanguage | undefined>(undefined);

  readonly saved = output<void>();
  readonly cancelled = output<void>();

  readonly loading = signal(false);
  /** True while Save or Publish runs; locks the form so nobody edits what is being written. */
  readonly saving = signal(false);
  readonly staleSuggestion = signal<Record<string, unknown> | undefined>(undefined);
  readonly staleSuggestionLoading = signal(false);
  readonly previewRevealed = signal(false);

  protected readonly categoryHeadingLabel = computed(() =>
    categoryLabel(this.language.t().resources.resourcesList, this.category()),
  );

  private readonly slugManuallyEdited = signal(false);
  private suggestionRequested = false;
  private staleSuggestionRequested = false;

  private readonly duplicateSlugValidator: ValidatorFn = (control) => {
    const slug = (control.value as string).trim().toLowerCase();
    if (!slug) {
      return null;
    }
    const currentSlug = this.resource()?.slug;
    const isDuplicate = this.resourceService
      .resources()
      .some((resource) => resource.slug !== currentSlug && resource.slug.toLowerCase() === slug);
    return isDuplicate ? { duplicateSlug: true } : null;
  };

  readonly form = new FormGroup({
    title: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(TITLE_MAX_LENGTH)],
    }),
    slug: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(SLUG_PATTERN),
        this.duplicateSlugValidator,
      ],
    }),
    shortDescription: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(SHORT_DESCRIPTION_MAX_LENGTH)],
    }),
    images: new FormControl<GalleryImageValue[]>([], { nonNullable: true }),
    videoUrl: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(URL_PATTERN),
    }),
    veganLabel: new FormControl<VeganLabel | ''>('', { nonNullable: true }),
    veganSourceUrl: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(URL_PATTERN),
    }),
    sensitiveContent: new FormControl(false, { nonNullable: true }),
    categoryFields: new FormControl<Record<string, unknown>>({}, { nonNullable: true }),
  });

  constructor() {
    this.form.controls.title.valueChanges.subscribe((title) => {
      if (!this.slugManuallyEdited()) {
        this.form.controls.slug.setValue(slugify(title), { emitEvent: false });
      }
    });
    this.form.controls.slug.valueChanges.subscribe(() => {
      this.slugManuallyEdited.set(true);
    });
    // The proof field hides without a label: a bad link left in it would block the save.
    this.form.controls.veganLabel.valueChanges.subscribe((label) => {
      if (!label) {
        this.form.controls.veganSourceUrl.setValue('');
      }
    });

    effect(() => {
      const resource = this.resource();
      const category = this.category();
      const targetLanguage = this.targetLanguage();
      const sourceLanguage = this.sourceLanguage();
      const staleSource = this.staleSourceLanguage();
      const existing = resource?.translations[targetLanguage] as
        Record<string, unknown> | undefined;

      this.slugManuallyEdited.set(false);
      this.staleSuggestion.set(undefined);
      this.staleSuggestionLoading.set(false);
      this.previewRevealed.set(false);

      const sharedValues: Record<string, unknown> = {};
      if (resource) {
        const rawResource = resource as unknown as Record<string, unknown>;
        for (const key of SHARED_FIELD_KEYS[category]) {
          sharedValues[key] = rawResource[key];
        }
        if ('externalUrls' in sharedValues) {
          sharedValues['externalUrls'] = startingLinks(resource, targetLanguage);
        }
        if ('appLanguages' in sharedValues) {
          sharedValues['appLanguages'] = startingLanguages(resource, targetLanguage);
        }
      }
      const translatedValues: Record<string, unknown> = {};
      for (const key of TRANSLATED_FIELD_KEYS[category]) {
        if (existing && key in existing) {
          translatedValues[key] = existing[key];
        }
      }

      this.form.reset(
        {
          title: (existing?.['title'] as string) ?? '',
          slug: resource?.slug ?? '',
          shortDescription: (existing?.['shortDescription'] as string) ?? '',
          images: toGalleryValues(resource?.images, targetLanguage),
          videoUrl: (resource as unknown as { videoUrl?: string } | undefined)?.videoUrl ?? '',
          veganLabel: resource?.veganLabel ?? '',
          veganSourceUrl: resource?.veganSourceUrl ?? '',
          sensitiveContent: resource?.sensitiveContent ?? false,
          categoryFields: {
            ...DEFAULT_CATEGORY_FIELDS[category],
            ...sharedValues,
            ...translatedValues,
          },
        },
        { emitEvent: false },
      );

      if (!existing && resource && sourceLanguage && !this.suggestionRequested) {
        const sourceTranslation = resource.translations[sourceLanguage] as
          Record<string, unknown> | undefined;
        if (sourceTranslation) {
          this.suggestionRequested = true;
          this.requestSuggestion(category, targetLanguage, sourceLanguage, sourceTranslation);
        }
      }

      if (existing && resource && staleSource && !this.staleSuggestionRequested) {
        const sourceTranslation = resource.translations[staleSource] as
          Record<string, unknown> | undefined;
        if (sourceTranslation) {
          this.staleSuggestionRequested = true;
          this.loadStaleSuggestion(
            resource.slug,
            category,
            targetLanguage,
            staleSource,
            sourceTranslation,
          );
        }
      }
    });
  }

  protected previewStaleSuggestion(): void {
    this.previewRevealed.set(true);
  }

  protected suggestionDiffers(): boolean {
    const suggestion = this.staleSuggestion();
    if (!suggestion) {
      return false;
    }
    return (
      suggestion['title'] !== this.form.controls.title.value ||
      suggestion['shortDescription'] !== this.form.controls.shortDescription.value
    );
  }

  protected acceptSuggestion(): void {
    const suggestion = this.staleSuggestion();
    if (!suggestion) {
      return;
    }
    this.form.controls.title.setValue((suggestion['title'] as string) ?? '', { emitEvent: false });
    this.form.controls.shortDescription.setValue((suggestion['shortDescription'] as string) ?? '', {
      emitEvent: false,
    });
    const translatedKeys = TRANSLATED_FIELD_KEYS[this.category()];
    if (translatedKeys.length > 0) {
      const current = this.form.controls.categoryFields.value;
      const patched = { ...current };
      for (const key of translatedKeys) {
        if (key in suggestion) {
          patched[key] = suggestion[key];
        }
      }
      this.form.controls.categoryFields.setValue(patched, { emitEvent: false });
    }
  }

  protected async save(): Promise<void> {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    try {
      await this.persist();
      this.saved.emit();
    } catch {
      this.notifyActionFailed();
    } finally {
      this.saving.set(false);
    }
  }

  protected async publish(): Promise<void> {
    if (this.saving()) {
      return;
    }
    this.saving.set(true);
    try {
      const resource = await this.persist();
      await this.resourceService.publish(resource.id);
      this.saved.emit();
    } catch {
      this.notifyActionFailed();
    } finally {
      this.saving.set(false);
    }
  }

  protected cancel(): void {
    this.cancelled.emit();
  }

  private notifyActionFailed(): void {
    const form = this.language.t().resources.resourceForm;
    this.snackBar.open(form.actionFailedNotice, form.actionFailedDismiss);
  }

  private requestSuggestion(
    category: ResourceCategory,
    target: ContentLanguage,
    sourceLanguage: ContentLanguage,
    sourceTranslation: Record<string, unknown>,
  ): void {
    if (this.translationSuggestionService.disabled) {
      this.applySuggestionToForm(category, sourceTranslation);
      return;
    }
    this.loading.set(true);
    this.translationSuggestionService
      .suggest(
        { language: sourceLanguage, fields: this.translatableFields(category, sourceTranslation) },
        target,
      )
      .then((result) => {
        if (this.targetLanguage() !== target) {
          return;
        }
        this.applySuggestionToForm(category, result);
      })
      .catch(() => {
        if (this.targetLanguage() !== target) {
          return;
        }
        const resourceForm = this.language.t().resources.resourceForm;
        this.snackBar.open(
          resourceForm.suggestionFailedNotice,
          resourceForm.suggestionFailedDismiss,
        );
        this.applySuggestionToForm(category, sourceTranslation);
      })
      .finally(() => {
        if (this.targetLanguage() === target) {
          this.loading.set(false);
        }
      });
  }

  private loadStaleSuggestion(
    slug: string,
    category: ResourceCategory,
    targetLanguage: ContentLanguage,
    sourceLanguage: ContentLanguage,
    sourceTranslation: Record<string, unknown>,
  ): void {
    if (this.translationSuggestionService.disabled) {
      return;
    }
    const cached = this.staleSuggestionCache.get<Record<string, unknown>, Record<string, unknown>>(
      slug,
      targetLanguage,
      sourceTranslation,
    );
    if (cached) {
      this.staleSuggestion.set(cached);
      return;
    }

    this.staleSuggestionLoading.set(true);
    this.translationSuggestionService
      .suggest(
        { language: sourceLanguage, fields: this.translatableFields(category, sourceTranslation) },
        targetLanguage,
      )
      .then((result) => {
        this.staleSuggestionCache.set(slug, targetLanguage, sourceTranslation, result);
        this.staleSuggestion.set(result);
      })
      .catch(() => {
        const resourceForm = this.language.t().resources.resourceForm;
        this.snackBar.open(
          resourceForm.suggestionFailedNotice,
          resourceForm.suggestionFailedDismiss,
        );
      })
      .finally(() => {
        this.staleSuggestionLoading.set(false);
      });
  }

  private translatableFields(
    category: ResourceCategory,
    translation: Record<string, unknown>,
  ): Record<string, unknown> {
    const fields: Record<string, unknown> = {
      title: translation['title'],
      shortDescription: translation['shortDescription'],
    };
    for (const key of TRANSLATED_FIELD_KEYS[category]) {
      fields[key] = translation[key];
    }
    return fields;
  }

  private applySuggestionToForm(category: ResourceCategory, result: Record<string, unknown>): void {
    this.form.patchValue(
      {
        title: (result['title'] as string) ?? '',
        shortDescription: (result['shortDescription'] as string) ?? '',
      },
      { emitEvent: false },
    );
    const translatedKeys = TRANSLATED_FIELD_KEYS[category];
    if (translatedKeys.length > 0) {
      const current = this.form.controls.categoryFields.value;
      const patched = { ...current };
      for (const key of translatedKeys) {
        if (key in result) {
          patched[key] = result[key];
        }
      }
      this.form.controls.categoryFields.setValue(patched, { emitEvent: false });
    }
  }

  private async persist(): Promise<Resource> {
    const {
      title,
      slug,
      shortDescription,
      images,
      videoUrl,
      veganLabel,
      veganSourceUrl,
      sensitiveContent,
      categoryFields,
    } = this.form.getRawValue();
    const category = this.category();
    const sharedKeys = SHARED_FIELD_KEYS[category];
    const sharedFields: Record<string, unknown> = {};
    const translation: Record<string, unknown> = { title, shortDescription };

    for (const [key, value] of Object.entries(categoryFields)) {
      if (sharedKeys.includes(key)) {
        sharedFields[key] = value;
      } else {
        translation[key] = value;
      }
    }

    const imagesPayload = await toGalleryPayload(images, this.targetLanguage());
    sharedFields['images'] = imagesPayload;
    sharedFields['videoUrl'] = videoUrl || undefined;
    const existing = this.resource();
    // On an update the server needs null to clear a label: an absent field stays as it is.
    const none = existing ? null : undefined;
    sharedFields['veganLabel'] = veganLabel || none;
    // A proof with no label says nothing.
    sharedFields['veganSourceUrl'] = (veganLabel && veganSourceUrl) || none;
    sharedFields['sensitiveContent'] = sensitiveContent || none;

    if (existing) {
      await this.resourceService.updateSharedFields(existing.id, sharedFields);
      return this.resourceService.saveTranslation(
        existing.id,
        this.targetLanguage(),
        translation as unknown as ResourceTranslation,
        slug,
      );
    }

    const createInput = {
      category,
      slug,
      sharedFields,
      language: this.targetLanguage(),
      translation,
    } as unknown as ResourceCreateInput;
    return this.resourceService.create(createInput);
  }
}

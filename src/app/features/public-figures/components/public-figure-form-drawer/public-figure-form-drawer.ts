import {
  ChangeDetectionStrategy,
  Component,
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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  PUBLIC_FIGURE_GROUPS,
  PublicFigure,
  PublicFigureGroup,
  PublicFigureTranslation,
} from '../../models/public-figure.model';
import {
  ContentLanguage,
  CONTENT_LANGUAGE_LABELS,
} from '../../../guide/models/content-language.model';
import { COUNTRY_CODES, countryDisplayName } from '../../../../shared/models/country.model';
import {
  PublicFigureSharedFields,
  PublicFigureService,
} from '../../services/public-figure.service';
import { TranslationSuggestionService } from '../../../../shared/services/translation-suggestion.service';
import { StaleTranslationSuggestionCache } from '../../../../shared/services/stale-translation-suggestion-cache.service';
import { MarkdownEditor } from '../../../../shared/components/markdown-editor/markdown-editor';
import { ImageGalleryInput } from '../../../../shared/components/image-gallery-input/image-gallery-input';
import { slugify } from '../../../../shared/utils/slugify';
import { URL_PATTERN, SLUG_PATTERN } from '../../../../shared/utils/patterns';
import { resolveImagePayload } from '../../../../shared/utils/image-payload';
import { ImageValue } from '../../../../shared/models/image-value.model';
import { GalleryImageValue } from '../../../../shared/models/gallery-image-value.model';
import { GALLERY_IMAGE_DESCRIPTION_MAX_LENGTH } from '../../../../shared/utils/gallery-limits';
import { BIO_MAX_LENGTH, NAME_MAX_LENGTH } from '../../utils/field-limits';
import { BusyOverlay } from '../../../../shared/components/busy-overlay/busy-overlay';
import { LanguageService } from '../../../../core/i18n/language.service';

@Component({
  selector: 'app-public-figure-form-drawer',
  imports: [
    BusyOverlay,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MarkdownEditor,
    ImageGalleryInput,
  ],
  templateUrl: './public-figure-form-drawer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'relative block h-full',
    '[attr.aria-busy]': 'saving()',
  },
})
export class PublicFigureFormDrawer {
  private readonly publicFigureService = inject(PublicFigureService);
  private readonly translationSuggestionService = inject(TranslationSuggestionService);
  private readonly staleSuggestionCache = inject(StaleTranslationSuggestionCache);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly language = inject(LanguageService);
  protected readonly contentLanguageLabels = CONTENT_LANGUAGE_LABELS;
  protected readonly nameMaxLength = NAME_MAX_LENGTH;
  protected readonly bioMaxLength = BIO_MAX_LENGTH;
  protected readonly groups = PUBLIC_FIGURE_GROUPS;
  protected readonly galleryDescriptionMaxLength = GALLERY_IMAGE_DESCRIPTION_MAX_LENGTH;
  protected readonly countryOptions = [...COUNTRY_CODES]
    .map((code) => ({ code, label: countryDisplayName(code, this.language.language()) }))
    .sort((a, b) => a.label.localeCompare(b.label));

  readonly publicFigure = input<PublicFigure | undefined>(undefined);
  readonly targetLanguage = input.required<ContentLanguage>();
  readonly sourceLanguage = input<ContentLanguage | undefined>(undefined);
  readonly staleSourceLanguage = input<ContentLanguage | undefined>(undefined);

  readonly saved = output<void>();
  readonly cancelled = output<void>();

  readonly loading = signal(false);
  /** True while Save or Publish runs; locks the form so nobody edits what is being written. */
  readonly saving = signal(false);
  readonly staleSuggestion = signal<PublicFigureTranslation | undefined>(undefined);
  readonly staleSuggestionLoading = signal(false);
  readonly previewRevealed = signal(false);

  private readonly slugManuallyEdited = signal(false);
  private suggestionRequested = false;
  private staleSuggestionRequested = false;

  private readonly duplicateSlugValidator: ValidatorFn = (control) => {
    const slug = (control.value as string).trim().toLowerCase();
    if (!slug) {
      return null;
    }
    const currentSlug = this.publicFigure()?.slug;
    const isDuplicate = this.publicFigureService
      .publicFigures()
      .some((figure) => figure.slug !== currentSlug && figure.slug.toLowerCase() === slug);
    return isDuplicate ? { duplicateSlug: true } : null;
  };

  readonly form = new FormGroup({
    group: new FormControl<PublicFigureGroup>('creator', { nonNullable: true }),
    name: new FormControl('', { nonNullable: true, validators: Validators.required }),
    slug: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(SLUG_PATTERN),
        this.duplicateSlugValidator,
      ],
    }),
    bio: new FormControl('', { nonNullable: true, validators: Validators.required }),
    images: new FormControl<GalleryImageValue[]>([], { nonNullable: true }),
    videoUrl: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(URL_PATTERN),
    }),
    countryCode: new FormControl<string | null>(null),
    sourceUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(URL_PATTERN)],
    }),
    sourceDate: new FormControl('', { nonNullable: true, validators: Validators.required }),
    website: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(URL_PATTERN),
    }),
    instagram: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(URL_PATTERN),
    }),
    youtube: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(URL_PATTERN),
    }),
    tiktok: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(URL_PATTERN),
    }),
    twitch: new FormControl('', {
      nonNullable: true,
      validators: Validators.pattern(URL_PATTERN),
    }),
  });

  constructor() {
    this.form.controls.name.valueChanges.subscribe((name) => {
      if (!this.slugManuallyEdited()) {
        this.form.controls.slug.setValue(slugify(name), { emitEvent: false });
      }
    });
    this.form.controls.slug.valueChanges.subscribe(() => {
      this.slugManuallyEdited.set(true);
    });

    effect(() => {
      const publicFigure = this.publicFigure();
      const targetLanguage = this.targetLanguage();
      const sourceLanguage = this.sourceLanguage();
      const staleSource = this.staleSourceLanguage();
      const existing = publicFigure?.translations[targetLanguage];

      this.slugManuallyEdited.set(false);
      this.staleSuggestion.set(undefined);
      this.staleSuggestionLoading.set(false);
      this.previewRevealed.set(false);

      this.form.reset(
        {
          group: publicFigure?.group ?? 'creator',
          name: existing?.name ?? '',
          slug: publicFigure?.slug ?? '',
          bio: existing?.bio ?? '',
          images: (publicFigure?.images ?? []).map((image) => ({
            image: { kind: 'url', url: image.url } as ImageValue,
            description: image.description,
          })),
          videoUrl: publicFigure?.videoUrl ?? '',
          countryCode: publicFigure?.countryCode ?? null,
          sourceUrl: publicFigure?.sourceUrl ?? '',
          sourceDate: publicFigure?.sourceDate ?? '',
          website: publicFigure?.socialLinks.website ?? '',
          instagram: publicFigure?.socialLinks.instagram ?? '',
          youtube: publicFigure?.socialLinks.youtube ?? '',
          tiktok: publicFigure?.socialLinks.tiktok ?? '',
          twitch: publicFigure?.socialLinks.twitch ?? '',
        },
        { emitEvent: false },
      );

      if (publicFigure) {
        this.form.controls.group.disable({ emitEvent: false });
      } else {
        this.form.controls.group.enable({ emitEvent: false });
      }

      if (!existing && publicFigure && sourceLanguage && !this.suggestionRequested) {
        const sourceTranslation = publicFigure.translations[sourceLanguage];
        if (sourceTranslation) {
          this.suggestionRequested = true;
          this.requestSuggestion(targetLanguage, sourceLanguage, sourceTranslation);
        }
      }

      if (existing && publicFigure && staleSource && !this.staleSuggestionRequested) {
        const sourceTranslation = publicFigure.translations[staleSource];
        if (sourceTranslation) {
          this.staleSuggestionRequested = true;
          this.loadStaleSuggestion(
            publicFigure.slug,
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
      suggestion.name !== this.form.controls.name.value ||
      suggestion.bio !== this.form.controls.bio.value
    );
  }

  protected acceptSuggestion(): void {
    const suggestion = this.staleSuggestion();
    if (!suggestion) {
      return;
    }
    this.form.patchValue({ name: suggestion.name, bio: suggestion.bio }, { emitEvent: false });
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
      const publicFigure = await this.persist();
      await this.publicFigureService.publish(publicFigure.id);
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
    const form = this.language.t().publicFigures.publicFigureForm;
    this.snackBar.open(form.actionFailedNotice, form.actionFailedDismiss);
  }

  private requestSuggestion(
    target: ContentLanguage,
    sourceLanguage: ContentLanguage,
    sourceTranslation: PublicFigureTranslation,
  ): void {
    this.loading.set(true);
    this.translationSuggestionService
      .suggest({ language: sourceLanguage, fields: { ...sourceTranslation } }, target)
      .then((result) => {
        if (this.targetLanguage() !== target) {
          return;
        }
        this.applySuggestionToForm(result as unknown as PublicFigureTranslation);
      })
      .catch(() => {
        if (this.targetLanguage() !== target) {
          return;
        }
        const publicFigureForm = this.language.t().publicFigures.publicFigureForm;
        this.snackBar.open(
          publicFigureForm.suggestionFailedNotice,
          publicFigureForm.suggestionFailedDismiss,
        );
        this.applySuggestionToForm(sourceTranslation);
      })
      .finally(() => {
        if (this.targetLanguage() === target) {
          this.loading.set(false);
        }
      });
  }

  private loadStaleSuggestion(
    slug: string,
    targetLanguage: ContentLanguage,
    sourceLanguage: ContentLanguage,
    sourceTranslation: PublicFigureTranslation,
  ): void {
    const cached = this.staleSuggestionCache.get<PublicFigureTranslation, PublicFigureTranslation>(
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
      .suggest({ language: sourceLanguage, fields: { ...sourceTranslation } }, targetLanguage)
      .then((result) => {
        const translation = result as unknown as PublicFigureTranslation;
        this.staleSuggestionCache.set(slug, targetLanguage, sourceTranslation, translation);
        this.staleSuggestion.set(translation);
      })
      .catch(() => {
        const publicFigureForm = this.language.t().publicFigures.publicFigureForm;
        this.snackBar.open(
          publicFigureForm.suggestionFailedNotice,
          publicFigureForm.suggestionFailedDismiss,
        );
      })
      .finally(() => {
        this.staleSuggestionLoading.set(false);
      });
  }

  private applySuggestionToForm(result: PublicFigureTranslation): void {
    this.form.patchValue({ name: result.name ?? '', bio: result.bio ?? '' }, { emitEvent: false });
  }

  private async persist(): Promise<PublicFigure> {
    const {
      group,
      name,
      slug,
      bio,
      images,
      videoUrl,
      countryCode,
      sourceUrl,
      sourceDate,
      website,
      instagram,
      youtube,
      tiktok,
      twitch,
    } = this.form.getRawValue();

    const translation: PublicFigureTranslation = { name, bio };
    const imagesPayload = await Promise.all(
      images
        .filter((row): row is GalleryImageValue & { image: ImageValue } => row.image !== undefined)
        .map(async (row) => ({
          ...(await resolveImagePayload(row.image)),
          description: row.description,
        })),
    );
    const sharedFields: PublicFigureSharedFields = {
      images: imagesPayload,
      videoUrl: videoUrl || undefined,
      countryCode: countryCode || undefined,
      sourceUrl,
      sourceDate,
      socialLinks: {
        website: website || undefined,
        instagram: instagram || undefined,
        youtube: youtube || undefined,
        tiktok: tiktok || undefined,
        twitch: twitch || undefined,
      },
    };

    const existing = this.publicFigure();
    if (existing) {
      await this.publicFigureService.updateSharedFields(existing.id, sharedFields);
      return this.publicFigureService.saveTranslation(
        existing.id,
        this.targetLanguage(),
        translation,
        slug,
      );
    }

    return this.publicFigureService.create({
      group,
      slug,
      sharedFields,
      language: this.targetLanguage(),
      translation,
    });
  }
}

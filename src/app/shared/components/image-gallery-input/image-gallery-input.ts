import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  forwardRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  FormArray,
  FormControl,
  FormGroup,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ImageInput } from '../image-input/image-input';
import { ImageValue } from '../../models/image-value.model';
import { GalleryImage } from '../../models/gallery-image.model';
import { GalleryImageValue } from '../../models/gallery-image-value.model';
import { fallbackCaption, savedImageOf } from '../../utils/gallery-captions';
import { GALLERY_IMAGE_CREDIT_MAX_LENGTH, MAX_GALLERY_IMAGES } from '../../utils/gallery-limits';
import { URL_PATTERN } from '../../utils/patterns';
import { LanguageService } from '../../../core/i18n/language.service';

type GalleryRowGroup = FormGroup<{
  image: FormControl<ImageValue | undefined>;
  description: FormControl<string>;
  credit: FormControl<string>;
  creditUrl: FormControl<string>;
  saved: FormControl<GalleryImage | undefined>;
}>;

@Component({
  selector: 'app-image-gallery-input',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatIconModule,
    ImageInput,
  ],
  templateUrl: './image-gallery-input.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImageGalleryInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => ImageGalleryInput), multi: true },
  ],
})
export class ImageGalleryInput implements ControlValueAccessor, Validator, AfterViewInit {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly language = inject(LanguageService);

  readonly imageRowLabel = input.required<string>();
  readonly addButtonLabel = input.required<string>();
  readonly descriptionLabel = input.required<string>();
  readonly descriptionMaxLength = input<number | undefined>(undefined);
  readonly maxImages = input(MAX_GALLERY_IMAGES);

  protected readonly creditMaxLength = GALLERY_IMAGE_CREDIT_MAX_LENGTH;

  readonly rows = new FormArray<GalleryRowGroup>([]);

  private readonly addButtonRef = viewChild('addButton', { read: ElementRef<HTMLButtonElement> });

  private onChange: (value: GalleryImageValue[]) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    this.rows.valueChanges.subscribe((values) => {
      const galleryValues = values
        .filter((row) => row.image !== undefined)
        .map(({ image, saved, ...texts }): GalleryImageValue => {
          const description = texts.description?.trim();
          const credit = texts.credit?.trim();
          const creditUrl = texts.creditUrl?.trim();
          return {
            image,
            ...(description && { description }),
            ...(credit && { credit }),
            ...(creditUrl && { creditUrl }),
            ...(saved && { saved }),
          };
        });
      this.onChange(galleryValues);
    });
    this.rows.statusChanges.subscribe(() => this.onValidatorChange());
  }

  ngAfterViewInit(): void {
    // Each row's `app-image-input` composes its own NG_VALIDATORS onto the
    // row's `image` control from *its* `ngOnChanges`, which runs while
    // Angular is still rendering this component's view — i.e. after the
    // host form control's own initial `updateValueAndValidity()` already ran
    // `validate()` once with stale (pre-composition) row validity, and with
    // `emitEvent: false` the whole way up, so `rows.statusChanges` never
    // fired to correct it. Now that the view (and every nested value
    // accessor) has settled, re-validate for real.
    this.rows.updateValueAndValidity({ emitEvent: true });
  }

  writeValue(value: GalleryImageValue[] | undefined): void {
    this.rows.clear({ emitEvent: false });
    (value ?? []).forEach((item) => this.rows.push(this.buildRow(item), { emitEvent: false }));
    this.cdr.markForCheck();
  }

  registerOnChange(fn: (value: GalleryImageValue[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    if (isDisabled) {
      this.rows.disable({ emitEvent: false });
    } else {
      this.rows.enable({ emitEvent: false });
    }
  }

  validate(_control?: AbstractControl): ValidationErrors | null {
    return this.rows.valid ? null : { imageGallery: true };
  }

  onBlur(): void {
    this.onTouched();
  }

  rowLabel(index: number): string {
    return `${this.imageRowLabel()} (${index + 1}/${this.maxImages()})`;
  }

  /** The caption in another language, while this language has none. */
  otherCaption(row: GalleryRowGroup): string | undefined {
    const value = row.getRawValue();
    const saved = savedImageOf(value);
    return saved && !value.description.trim() ? fallbackCaption(saved) : undefined;
  }

  addRow(): void {
    if (this.rows.length >= this.maxImages()) {
      return;
    }
    this.rows.push(this.buildRow());
    this.cdr.markForCheck();
  }

  removeRow(index: number): void {
    this.rows.removeAt(index);
    this.cdr.markForCheck();
    // The row (and its focused remove button) is gone from the DOM after this change
    // detection cycle; without an explicit target, focus would silently fall back to
    // <body>. The add button is always present, so it's a safe, predictable landing spot.
    const timeoutId = setTimeout(() => this.addButtonRef()?.nativeElement?.focus());
    this.destroyRef.onDestroy(() => clearTimeout(timeoutId));
  }

  private buildRow(item?: GalleryImageValue): GalleryRowGroup {
    const row: GalleryRowGroup = new FormGroup({
      // Pass a boxed FormControlState so an `undefined` value is preserved
      // as-is: passing `undefined` directly as the constructor's first
      // argument would trigger Angular's own default parameter (which
      // resolves to `null`).
      image: new FormControl<ImageValue | undefined>(
        { value: item?.image, disabled: false },
        { nonNullable: true },
      ),
      description: new FormControl(item?.description ?? '', { nonNullable: true }),
      credit: new FormControl(item?.credit ?? '', { nonNullable: true }),
      creditUrl: new FormControl(item?.creditUrl ?? '', {
        nonNullable: true,
        validators: Validators.pattern(URL_PATTERN),
      }),
      saved: new FormControl<GalleryImage | undefined>(
        { value: item?.saved, disabled: false },
        { nonNullable: true },
      ),
    });
    // Another picture has another author: the stored credit must not stay on it.
    row.controls.image.valueChanges.subscribe((image) => {
      const { saved, credit, creditUrl } = row.getRawValue();
      if (!saved || savedImageOf({ image, saved })) {
        return;
      }
      if (saved.credit && credit === saved.credit) {
        row.controls.credit.setValue('');
      }
      if (saved.creditUrl && creditUrl === saved.creditUrl) {
        row.controls.creditUrl.setValue('');
      }
    });
    return row;
  }
}

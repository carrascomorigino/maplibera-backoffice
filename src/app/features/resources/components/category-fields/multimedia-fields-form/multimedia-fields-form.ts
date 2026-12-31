import {
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  inject,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  FormControl,
  FormGroup,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
  ValidationErrors,
  Validator,
  Validators,
} from '@angular/forms';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { LanguageLinks, MultimediaType } from '../../../models/resource.model';
import {
  LanguageLinksInput,
  languageLinksValidator,
} from '../../language-links-input/language-links-input';
import { SelectEscapeDirective } from '../../../../../shared/directives/select-escape.directive';
import { LanguageService } from '../../../../../core/i18n/language.service';

export interface MultimediaFieldsValue {
  mediaType: MultimediaType;
  animated?: boolean;
  externalUrls: LanguageLinks;
}

/** The types that can be animated. The checkbox shows only for these. */
const ANIMATED_TYPES: readonly MultimediaType[] = ['movie', 'short', 'series'];

@Component({
  selector: 'app-multimedia-fields-form',
  imports: [
    ReactiveFormsModule,
    MatCheckboxModule,
    MatFormFieldModule,
    LanguageLinksInput,
    MatSelectModule,
    SelectEscapeDirective,
  ],
  templateUrl: './multimedia-fields-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => MultimediaFieldsForm),
      multi: true,
    },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => MultimediaFieldsForm), multi: true },
  ],
})
export class MultimediaFieldsForm implements ControlValueAccessor, Validator {
  protected readonly language = inject(LanguageService);
  /** An item saved with a type that new items cannot have: it keeps it until someone changes it. */
  protected readonly legacyType = signal<'book' | 'cartoon' | undefined>(undefined);

  readonly form = new FormGroup({
    mediaType: new FormControl<MultimediaType>('documentary', {
      nonNullable: true,
      validators: Validators.required,
    }),
    animated: new FormControl(false, { nonNullable: true }),
    externalUrls: new FormControl<LanguageLinks>({}, {
      nonNullable: true,
      validators: languageLinksValidator,
    }),
  });

  private readonly mediaType = signal<MultimediaType>('documentary');
  protected readonly canBeAnimated = computed(() => ANIMATED_TYPES.includes(this.mediaType()));

  private onChange: (value: MultimediaFieldsValue) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    this.form.controls.mediaType.valueChanges.subscribe((type) => this.mediaType.set(type));
    this.form.valueChanges.subscribe(() => this.onChange(this.value()));
    this.form.statusChanges.subscribe(() => this.onValidatorChange());
  }

  writeValue(value: MultimediaFieldsValue | undefined): void {
    const type = value?.mediaType ?? 'documentary';
    this.legacyType.set(type === 'book' || type === 'cartoon' ? type : undefined);
    this.mediaType.set(type);
    this.form.reset(
      {
        mediaType: type,
        animated: value?.animated ?? false,
        externalUrls: value?.externalUrls ?? {},
      },
      { emitEvent: false },
    );
  }

  registerOnChange(fn: (value: MultimediaFieldsValue) => void): void {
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
      this.form.disable({ emitEvent: false });
    } else {
      this.form.enable({ emitEvent: false });
    }
  }

  validate(_control?: AbstractControl): ValidationErrors | null {
    return this.form.valid ? null : { multimediaFields: true };
  }

  onBlur(): void {
    this.onTouched();
  }

  /** The mark of a hidden checkbox does not go out: a podcast is not animated. */
  private value(): MultimediaFieldsValue {
    const value = this.form.getRawValue();
    return { ...value, animated: value.animated && ANIMATED_TYPES.includes(value.mediaType) };
  }
}

import { ChangeDetectionStrategy, Component, forwardRef, inject, input } from '@angular/core';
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
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import {
  ContentLanguage,
  CONTENT_LANGUAGES,
  CONTENT_LANGUAGE_LABELS,
} from '../../../guide/models/content-language.model';
import { LanguageLinks } from '../../models/resource.model';
import { URL_PATTERN } from '../../../../shared/utils/patterns';
import { LanguageService } from '../../../../core/i18n/language.service';

const linkPattern = Validators.pattern(URL_PATTERN);
const linkControl = () => new FormControl('', { nonNullable: true, validators: linkPattern });

/**
 * One good link at least, and no bad one. The form that holds this input must have it on its control too: an input inside
 * another input is not there yet when the outer one says for the first time if it is valid.
 */
export const languageLinksValidator: ValidatorFn = ({ value }) => {
  const links = Object.values((value ?? {}) as LanguageLinks);
  const isValid = links.length > 0 && links.every((link) => !linkPattern(new FormControl(link)));
  return isValid ? null : { languageLinks: true };
};

/** The link of each language. The phone app does not show the item in a language with no link. */
@Component({
  selector: 'app-language-links-input',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule],
  templateUrl: './language-links-input.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => LanguageLinksInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => LanguageLinksInput), multi: true },
  ],
})
export class LanguageLinksInput implements ControlValueAccessor, Validator {
  protected readonly language = inject(LanguageService);
  protected readonly languages = CONTENT_LANGUAGES;
  protected readonly languageLabels = CONTENT_LANGUAGE_LABELS;

  readonly label = input.required<string>();

  readonly form = new FormGroup<Record<ContentLanguage, FormControl<string>>>({
    es: linkControl(),
    en: linkControl(),
    fr: linkControl(),
    pt: linkControl(),
  });

  private onChange: (value: LanguageLinks) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    this.form.valueChanges.subscribe(() => this.onChange(this.links()));
    this.form.statusChanges.subscribe(() => this.onValidatorChange());
  }

  writeValue(value: LanguageLinks | undefined): void {
    this.form.reset(value ?? {}, { emitEvent: false });
  }

  registerOnChange(fn: (value: LanguageLinks) => void): void {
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
    return languageLinksValidator(new FormControl(this.links()));
  }

  protected onBlur(): void {
    this.onTouched();
  }

  /** An empty field is not a link: the language is left out. */
  private links(): LanguageLinks {
    return Object.fromEntries(
      Object.entries(this.form.getRawValue())
        .map(([language, link]) => [language, link.trim()])
        .filter(([, link]) => link),
    );
  }
}

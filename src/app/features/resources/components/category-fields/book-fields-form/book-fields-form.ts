import { ChangeDetectionStrategy, Component, forwardRef, inject } from '@angular/core';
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
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { BookType, LanguageLinks } from '../../../models/resource.model';
import {
  LanguageLinksInput,
  languageLinksValidator,
} from '../../language-links-input/language-links-input';
import { SelectEscapeDirective } from '../../../../../shared/directives/select-escape.directive';
import { LanguageService } from '../../../../../core/i18n/language.service';

export interface BookFieldsValue {
  bookType: BookType;
  externalUrls: LanguageLinks;
}

@Component({
  selector: 'app-book-fields-form',
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    LanguageLinksInput,
    MatSelectModule,
    SelectEscapeDirective,
  ],
  templateUrl: './book-fields-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => BookFieldsForm),
      multi: true,
    },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BookFieldsForm), multi: true },
  ],
})
export class BookFieldsForm implements ControlValueAccessor, Validator {
  protected readonly language = inject(LanguageService);

  readonly form = new FormGroup({
    bookType: new FormControl<BookType>('ethics', {
      nonNullable: true,
      validators: Validators.required,
    }),
    externalUrls: new FormControl<LanguageLinks>({}, {
      nonNullable: true,
      validators: languageLinksValidator,
    }),
  });

  private onChange: (value: BookFieldsValue) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    this.form.valueChanges.subscribe(() => this.onChange(this.form.getRawValue()));
    this.form.statusChanges.subscribe(() => this.onValidatorChange());
  }

  writeValue(value: BookFieldsValue | undefined): void {
    this.form.reset(
      {
        bookType: value?.bookType ?? 'ethics',
        externalUrls: value?.externalUrls ?? {},
      },
      { emitEvent: false },
    );
  }

  registerOnChange(fn: (value: BookFieldsValue) => void): void {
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
    return this.form.valid ? null : { bookFields: true };
  }

  onBlur(): void {
    this.onTouched();
  }
}

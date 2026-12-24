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
import { MatInputModule } from '@angular/material/input';
import { StringListEditor } from '../../../../../shared/components/string-list-editor/string-list-editor';
import { URL_PATTERN } from '../../../../../shared/utils/patterns';
import { LanguageService } from '../../../../../core/i18n/language.service';

export interface GameFieldsValue {
  externalUrl: string;
  platforms: string[];
}

@Component({
  selector: 'app-game-fields-form',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, StringListEditor],
  templateUrl: './game-fields-form.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => GameFieldsForm), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => GameFieldsForm), multi: true },
  ],
})
export class GameFieldsForm implements ControlValueAccessor, Validator {
  protected readonly language = inject(LanguageService);

  readonly form = new FormGroup({
    externalUrl: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(URL_PATTERN)],
    }),
    platforms: new FormControl<string[]>([], { nonNullable: true }),
  });

  private onChange: (value: GameFieldsValue) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    this.form.valueChanges.subscribe(() => this.onChange(this.form.getRawValue()));
    this.form.statusChanges.subscribe(() => this.onValidatorChange());
  }

  writeValue(value: GameFieldsValue | undefined): void {
    this.form.reset(
      {
        externalUrl: value?.externalUrl ?? '',
        platforms: value?.platforms ?? [],
      },
      { emitEvent: false },
    );
  }

  registerOnChange(fn: (value: GameFieldsValue) => void): void {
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
    return this.form.valid ? null : { gameFields: true };
  }

  onBlur(): void {
    this.onTouched();
  }
}

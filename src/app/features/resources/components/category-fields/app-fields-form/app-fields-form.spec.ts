import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { AppFieldsForm, AppFieldsValue } from './app-fields-form';

@Component({
  selector: 'app-host',
  imports: [ReactiveFormsModule, AppFieldsForm],
  template: `<app-app-fields-form [formControl]="control" />`,
})
class HostComponent {
  control = new FormControl<AppFieldsValue>(
    { appStoreUrl: '', playStoreUrl: '', appLanguages: ['en'] },
    { nonNullable: true },
  );
}

describe('AppFieldsForm', () => {
  function createFixture() {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideNoopAnimations()],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('is valid with all fields empty (both store URLs optional)', () => {
    const fixture = createFixture();

    expect(fixture.componentInstance.control.valid).toBe(true);
  });

  it('needs to know a language of the app', () => {
    const { control } = createFixture().componentInstance;

    control.setValue({ appStoreUrl: '', playStoreUrl: '', appLanguages: [] });

    expect(control.valid).toBe(false);
  });

  it('is invalid when appStoreUrl is filled but not a valid URL', () => {
    const fixture = createFixture();

    fixture.componentInstance.control.setValue({
      appStoreUrl: 'not-a-url',
      playStoreUrl: '', appLanguages: ['en'],
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.control.valid).toBe(false);
  });

  it('is valid with a well-formed appStoreUrl', () => {
    const fixture = createFixture();

    fixture.componentInstance.control.setValue({
      appStoreUrl: 'https://apps.apple.com/app/id123',
      playStoreUrl: '', appLanguages: ['en'],
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.control.valid).toBe(true);
  });
});

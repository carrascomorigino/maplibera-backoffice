import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LanguageLinks } from '../../models/resource.model';
import { LanguageLinksInput } from './language-links-input';

@Component({
  selector: 'app-host',
  imports: [ReactiveFormsModule, LanguageLinksInput],
  template: `<app-language-links-input [formControl]="control" label="Page of the book" />`,
})
class HostComponent {
  control = new FormControl<LanguageLinks>({}, { nonNullable: true });
}

describe('LanguageLinksInput', () => {
  function createFixture() {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideNoopAnimations()],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture;
  }

  function type(fixture: ReturnType<typeof createFixture>, language: string, value: string): void {
    const input = fixture.nativeElement.querySelector(
      `[data-testid="link-${language}"]`,
    ) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  it('has one field for each content language, in a group with a name', () => {
    const element = createFixture().nativeElement as HTMLElement;

    expect(element.querySelectorAll('input')).toHaveLength(4);
    expect(element.querySelector('fieldset legend')?.textContent).toContain('Page of the book');
  });

  it('needs a link in one language at least, and only good links', () => {
    const fixture = createFixture();
    const { control } = fixture.componentInstance;
    expect(control.valid).toBe(false);

    type(fixture, 'es', 'https://example.com/libro');
    expect(control.valid).toBe(true);
    type(fixture, 'en', 'not-a-url');
    expect(control.valid).toBe(false);
    type(fixture, 'en', '');
    expect(control.valid).toBe(true);
  });

  it('gives only the languages that have a link', () => {
    const fixture = createFixture();
    fixture.componentInstance.control.setValue({
      es: 'https://example.com/libro',
      en: 'https://example.com/book',
    });
    fixture.detectChanges();

    type(fixture, 'es', '  ');

    expect(fixture.componentInstance.control.value).toEqual({ en: 'https://example.com/book' });
  });
});

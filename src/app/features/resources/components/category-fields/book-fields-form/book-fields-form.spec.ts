import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { LanguageService } from '../../../../../core/i18n/language.service';
import { BookFieldsForm, BookFieldsValue } from './book-fields-form';

@Component({
  selector: 'app-host',
  imports: [ReactiveFormsModule, BookFieldsForm],
  template: `<app-book-fields-form [formControl]="control" />`,
})
class HostComponent {
  control = new FormControl<BookFieldsValue>(
    { bookType: 'ethics', externalUrls: {} },
    { nonNullable: true },
  );
}

describe('BookFieldsForm', () => {
  function createFixture() {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideNoopAnimations()],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('needs a valid link to the page of the book', () => {
    const { control } = createFixture().componentInstance;

    expect(control.valid).toBe(false);
    control.setValue({ bookType: 'recipes', externalUrls: { es: 'not-a-url' } });
    expect(control.valid).toBe(false);
    control.setValue({ bookType: 'recipes', externalUrls: { es: 'https://example.com/book' } });
    expect(control.valid).toBe(true);
  });

  it('offers every type of book, recipes included', async () => {
    const fixture = createFixture();
    const labels = TestBed.inject(LanguageService).t().resources.categoryFields.books;
    (fixture.nativeElement.querySelector('.mat-mdc-select-trigger') as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const options = [...document.querySelectorAll('mat-option')].map((o) => o.textContent?.trim());
    expect(options).toEqual([
      labels.bookTypeEthics,
      labels.bookTypeGuide,
      labels.bookTypeRecipes,
      labels.bookTypeHealth,
      labels.bookTypeChildren,
      labels.bookTypeStories,
    ]);
  });
});

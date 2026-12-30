import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { LanguageService } from '../../../../../core/i18n/language.service';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MultimediaFieldsForm, MultimediaFieldsValue } from './multimedia-fields-form';

@Component({
  selector: 'app-host',
  imports: [ReactiveFormsModule, MultimediaFieldsForm],
  template: `<app-multimedia-fields-form [formControl]="control" />`,
})
class HostComponent {
  control = new FormControl<MultimediaFieldsValue>(
    { mediaType: 'documentary', externalUrl: '' },
    { nonNullable: true },
  );
}

describe('MultimediaFieldsForm', () => {
  function createFixture() {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideNoopAnimations()],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('is invalid when the external URL is missing', () => {
    const fixture = createFixture();

    expect(fixture.componentInstance.control.valid).toBe(false);
  });

  it('becomes valid with a media type and a valid external URL', () => {
    const fixture = createFixture();

    fixture.componentInstance.control.setValue({
      mediaType: 'podcast',
      externalUrl: 'https://open.spotify.com/show/123',
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.control.valid).toBe(true);
  });

  it('offers every media type in order', async () => {
    const fixture = createFixture();
    const labels = TestBed.inject(LanguageService).t().resources.categoryFields.multimedia;

    (fixture.nativeElement.querySelector('.mat-mdc-select-trigger') as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();

    const options = [...document.querySelectorAll('mat-option')].map((o) => o.textContent?.trim());
    expect(options).toEqual([
      labels.mediaTypeDocumentary,
      labels.mediaTypeMovie,
      labels.mediaTypeSeries,
      labels.mediaTypeCartoon,
      labels.mediaTypePodcast,
      labels.mediaTypeRecipe,
      labels.mediaTypeEbook,
    ]);
  });

  it('still shows the type of an item that was saved as a book', async () => {
    const fixture = createFixture();
    fixture.componentInstance.control.setValue({
      mediaType: 'book',
      externalUrl: 'https://example.com/book',
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const labels = TestBed.inject(LanguageService).t().resources.categoryFields.multimedia;
    expect(fixture.nativeElement.querySelector('mat-select').textContent).toContain(
      labels.mediaTypeBook,
    );
  });

  it('is invalid when the external URL is not a valid URL', () => {
    const fixture = createFixture();

    fixture.componentInstance.control.setValue({
      mediaType: 'book',
      externalUrl: 'not-a-url',
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.control.valid).toBe(false);
  });
});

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
    { mediaType: 'documentary', externalUrls: {} },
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
      externalUrls: { es: 'https://open.spotify.com/show/123' },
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
      labels.mediaTypeShort,
      labels.mediaTypeSeries,
      labels.mediaTypePodcast,
      labels.mediaTypeRecipe,
      labels.mediaTypeEbook,
    ]);
  });

  it('lets a film, a short or a series be animated, and no other type', () => {
    const fixture = createFixture();
    const checkbox = () =>
      fixture.nativeElement.querySelector(
        '[data-testid="animated-checkbox"] input',
      ) as HTMLInputElement | null;
    const setType = (mediaType: MultimediaFieldsValue['mediaType'], animated?: boolean) => {
      fixture.componentInstance.control.setValue({
        mediaType,
        animated,
        externalUrls: { es: 'https://example.com/film' },
      });
      fixture.detectChanges();
    };

    setType('podcast');
    expect(checkbox()).toBeNull();
    for (const type of ['movie', 'short', 'series'] as const) {
      setType(type, true);
      expect(checkbox()?.checked).toBe(true);
    }
    setType('short');
    checkbox()?.click();
    expect(fixture.componentInstance.control.value.animated).toBe(true);
  });

  it('takes the animated mark off when the type cannot have it', async () => {
    const fixture = createFixture();
    fixture.componentInstance.control.setValue({
      mediaType: 'movie',
      animated: true,
      externalUrls: { es: 'https://example.com/film' },
    });
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.mat-mdc-select-trigger') as HTMLElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    (document.querySelector('mat-option') as HTMLElement).click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toMatchObject({
      mediaType: 'documentary',
      animated: false,
    });
  });

  it.each([
    ['book', 'mediaTypeBook'],
    ['cartoon', 'mediaTypeCartoon'],
  ] as const)(
    'still shows the old type of an item that was saved as a %s',
    async (mediaType, word) => {
      const fixture = createFixture();
      fixture.componentInstance.control.setValue({
        mediaType,
        externalUrls: { es: 'https://example.com/book' },
      });
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const labels = TestBed.inject(LanguageService).t().resources.categoryFields.multimedia;
      expect(fixture.nativeElement.querySelector('mat-select').textContent).toContain(labels[word]);
    },
  );

  it('is invalid when the external URL is not a valid URL', () => {
    const fixture = createFixture();

    fixture.componentInstance.control.setValue({
      mediaType: 'book',
      externalUrls: { es: 'not-a-url' },
    });
    fixture.detectChanges();

    expect(fixture.componentInstance.control.valid).toBe(false);
  });
});

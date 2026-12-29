import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PublicFigureFormDrawer } from './public-figure-form-drawer';
import { PublicFigureService } from '../../services/public-figure.service';
import { TranslationSuggestionService } from '../../../../shared/services/translation-suggestion.service';
import { LanguageService } from '../../../../core/i18n/language.service';
import {
  FakePublicFigureService,
  makePublicFigure,
} from '../../testing/fake-public-figure-service';

// A plain chain of microtask `await`s isn't deep enough here: resolving gallery images
// goes through `resolveImagePayload` (itself async) inside a `Promise.all(...).map(...)`,
// adding more microtask hops than the fixed-depth chain used elsewhere covers. Flushing at
// a macrotask boundary drains the whole microtask queue regardless of depth.
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('PublicFigureFormDrawer', () => {
  let service: FakePublicFigureService;
  let language: LanguageService;
  let suggestionService: { suggest: ReturnType<typeof vi.fn> };
  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    service = new FakePublicFigureService();
    suggestionService = { suggest: vi.fn() };
    snackBarOpen = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideNoopAnimations(),
        { provide: PublicFigureService, useValue: service },
        { provide: TranslationSuggestionService, useValue: suggestionService },
        { provide: MatSnackBar, useValue: { open: snackBarOpen } },
      ],
    });
    language = TestBed.inject(LanguageService);
  });

  function createFixture(targetLanguage: 'es' | 'en' | 'fr' | 'pt' = 'en') {
    const fixture = TestBed.createComponent(PublicFigureFormDrawer);
    fixture.componentRef.setInput('targetLanguage', targetLanguage);
    fixture.detectChanges();
    return fixture;
  }

  function buttons(fixture: ReturnType<typeof createFixture>) {
    return {
      save: fixture.nativeElement.querySelector('[data-testid="save-button"]') as HTMLButtonElement,
      publish: fixture.nativeElement.querySelector(
        '[data-testid="publish-button"]',
      ) as HTMLButtonElement | null,
      cancel: fixture.nativeElement.querySelector(
        '[data-testid="cancel-button"]',
      ) as HTMLButtonElement,
    };
  }

  function fillRequiredFields(component: PublicFigureFormDrawer) {
    component.form.controls.name.setValue('Friends of the River');
    component.form.controls.bio.setValue('Speaks for the animals');
    component.form.controls.sourceUrl.setValue('https://example.com/interview');
    component.form.controls.sourceDate.setValue('2026-03-01');
  }

  function existingPublicFigure() {
    const figure = makePublicFigure({
      slug: 'existing',
      group: 'creator',
      translations: { en: { name: 'Existing', bio: 'Desc' } },
    });
    service.seed([figure]);
    return figure;
  }

  it('defaults the group to creator and offers all five groups', () => {
    const fixture = createFixture();

    expect(fixture.componentInstance.form.controls.group.value).toBe('creator');
    expect(fixture.nativeElement.querySelectorAll('input[name="group"]')).toHaveLength(5);
  });

  it('enables the group control only when creating a new publicFigure', () => {
    const createFixtureInstance = createFixture();
    expect(createFixtureInstance.componentInstance.form.controls.group.disabled).toBe(false);

    const created = existingPublicFigure();
    const editFixture = TestBed.createComponent(PublicFigureFormDrawer);
    editFixture.componentRef.setInput('publicFigure', created);
    editFixture.componentRef.setInput('targetLanguage', 'en');
    editFixture.detectChanges();

    expect(editFixture.componentInstance.form.controls.group.disabled).toBe(true);
  });

  it.each(['name', 'bio', 'sourceUrl', 'sourceDate'] as const)(
    'disables Save while %s is empty',
    (field) => {
      const fixture = createFixture();
      const component = fixture.componentInstance;
      fillRequiredFields(component);
      fixture.detectChanges();
      expect(buttons(fixture).save.disabled).toBe(false);

      component.form.controls[field].setValue('');
      fixture.detectChanges();

      expect(buttons(fixture).save.disabled).toBe(true);
    },
  );

  it('rejects a source that is not a link', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    fillRequiredFields(component);

    component.form.controls.sourceUrl.setValue('an interview');
    fixture.detectChanges();

    expect(buttons(fixture).save.disabled).toBe(true);
  });

  it('allows social link fields to stay empty and rejects invalid URLs', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    fillRequiredFields(component);
    fixture.detectChanges();
    expect(buttons(fixture).save.disabled).toBe(false);

    component.form.controls.website.setValue('not-a-url');
    fixture.detectChanges();
    expect(buttons(fixture).save.disabled).toBe(true);

    component.form.controls.website.setValue('https://example.org');
    fixture.detectChanges();
    expect(buttons(fixture).save.disabled).toBe(false);
  });

  it('shows characters remaining for the name field', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;

    component.form.controls.name.setValue('Friends of the River');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      language.t().fieldLimits.charactersRemaining(100 - 'Friends of the River'.length),
    );
  });

  it('creates a draft publicFigure on Save', async () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    let saved = false;
    component.saved.subscribe(() => (saved = true));

    fillRequiredFields(component);
    fixture.detectChanges();
    buttons(fixture).save.click();
    await settle();

    expect(service.publicFigures()).toHaveLength(1);
    expect(service.publicFigures()[0].group).toBe('creator');
    expect(service.publicFigures()[0].status).toBe('draft');
    expect(service.publicFigures()[0].translations.en?.name).toBe('Friends of the River');
    expect(saved).toBe(true);
  });

  it('creates and publishes on Publish for a new publicFigure', async () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;

    fillRequiredFields(component);
    fixture.detectChanges();
    buttons(fixture).publish?.click();
    await settle();

    expect(service.publicFigures()[0].status).toBe('published');
  });

  it('shows an error notice when Save fails', async () => {
    service.create.mockRejectedValueOnce(new Error('network error'));
    const fixture = createFixture();
    const component = fixture.componentInstance;

    fillRequiredFields(component);
    fixture.detectChanges();
    buttons(fixture).save.click();
    await settle();

    expect(snackBarOpen).toHaveBeenCalled();
  });

  it('hides the Publish button when editing an existing publicFigure', () => {
    const created = existingPublicFigure();
    const fixture = TestBed.createComponent(PublicFigureFormDrawer);
    fixture.componentRef.setInput('publicFigure', created);
    fixture.componentRef.setInput('targetLanguage', 'en');
    fixture.detectChanges();

    expect(buttons(fixture).publish).toBeNull();
  });

  it('splits shared vs. translated fields correctly on save', async () => {
    const created = existingPublicFigure();
    const fixture = TestBed.createComponent(PublicFigureFormDrawer);
    fixture.componentRef.setInput('publicFigure', created);
    fixture.componentRef.setInput('targetLanguage', 'en');
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.form.controls.images.setValue([
      { image: { kind: 'url', url: 'https://example.com/new-logo.png' } },
    ]);
    component.form.controls.countryCode.setValue('AR');
    component.form.controls.sourceDate.setValue('2026-05-04');
    component.form.controls.twitch.setValue('https://twitch.tv/someone');
    component.form.controls.name.setValue('Updated name');
    fixture.detectChanges();
    buttons(fixture).save.click();
    await settle();

    const updated = service.publicFigures()[0];
    expect(updated.images).toEqual([
      { url: 'https://example.com/new-logo.png', description: undefined },
    ]);
    expect(updated.countryCode).toBe('AR');
    expect(updated.sourceUrl).toBe('https://example.com/interview');
    expect(updated.sourceDate).toBe('2026-05-04');
    expect(updated.socialLinks).toEqual({ twitch: 'https://twitch.tv/someone' });
    expect(updated.translations.en?.name).toBe('Updated name');
  });

  describe('slug', () => {
    it('auto-suggests a slug from the name until manually edited', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance;

      component.form.controls.name.setValue('River Guardians Collective');
      fixture.detectChanges();
      expect(component.form.controls.slug.value).toBe('river-guardians-collective');
    });

    it('blocks submission with a duplicate slug', () => {
      existingPublicFigure();
      const fixture = createFixture();
      const component = fixture.componentInstance;

      fillRequiredFields(component);
      component.form.controls.slug.setValue('existing');
      fixture.detectChanges();

      expect(component.form.controls.slug.hasError('duplicateSlug')).toBe(true);
      expect(buttons(fixture).save.disabled).toBe(true);
    });
  });

  describe('image gallery', () => {
    it('caps the image gallery at the default 3 images', () => {
      const fixture = createFixture();

      for (let i = 0; i < 3; i++) {
        (
          fixture.nativeElement.querySelector(
            '[data-testid="gallery-add-button"]',
          ) as HTMLButtonElement
        ).click();
        fixture.detectChanges();
      }

      expect(fixture.nativeElement.querySelectorAll('[data-testid="gallery-row"]')).toHaveLength(3);
      expect(
        (
          fixture.nativeElement.querySelector(
            '[data-testid="gallery-add-button"]',
          ) as HTMLButtonElement
        ).disabled,
      ).toBe(true);
    });
  });

  describe('video link', () => {
    it('rejects a malformed URL and accepts a valid one', () => {
      const fixture = createFixture();
      const component = fixture.componentInstance;

      fillRequiredFields(component);
      component.form.controls.videoUrl.setValue('not a url');
      fixture.detectChanges();

      expect(component.form.controls.videoUrl.hasError('pattern')).toBe(true);
      expect(buttons(fixture).save.disabled).toBe(true);

      component.form.controls.videoUrl.setValue('https://example.com/video.mp4');
      fixture.detectChanges();

      expect(component.form.controls.videoUrl.hasError('pattern')).toBe(false);
      expect(buttons(fixture).save.disabled).toBe(false);
    });

    it('round-trips through populate and persist', async () => {
      const existing = makePublicFigure({
        slug: 'with-video',
        videoUrl: 'https://example.com/video.mp4',
        translations: { en: { name: 'With video', bio: 'Desc' } },
      });
      service.seed([existing]);
      const fixture = TestBed.createComponent(PublicFigureFormDrawer);
      fixture.componentRef.setInput('publicFigure', existing);
      fixture.componentRef.setInput('targetLanguage', 'en');
      fixture.detectChanges();
      const component = fixture.componentInstance;

      expect(component.form.controls.videoUrl.value).toBe('https://example.com/video.mp4');

      component.form.controls.name.setValue('With video updated');
      fixture.detectChanges();
      buttons(fixture).save.click();
      await settle();

      expect(service.publicFigures()[0].videoUrl).toBe('https://example.com/video.mp4');
    });
  });

  describe('AI-suggested translation', () => {
    it('turned off: starts with the source text and sends nothing', () => {
      Object.assign(suggestionService, { disabled: true });
      const existing = existingPublicFigure();
      const fixture = TestBed.createComponent(PublicFigureFormDrawer);
      fixture.componentRef.setInput('publicFigure', existing);
      fixture.componentRef.setInput('targetLanguage', 'es');
      fixture.componentRef.setInput('sourceLanguage', 'en');
      fixture.detectChanges();

      expect(suggestionService.suggest).not.toHaveBeenCalled();
      expect(fixture.componentInstance.loading()).toBe(false);
      expect(fixture.componentInstance.form.controls.name.value).not.toBe('');
      expect(snackBarOpen).not.toHaveBeenCalled();
    });

    it('requests a suggestion when adding a new language and pre-fills on success', async () => {
      let resolveSuggest!: (value: Record<string, unknown>) => void;
      suggestionService.suggest.mockReturnValue(
        new Promise((resolve) => {
          resolveSuggest = resolve;
        }),
      );
      const existing = existingPublicFigure();
      const fixture = TestBed.createComponent(PublicFigureFormDrawer);
      fixture.componentRef.setInput('publicFigure', existing);
      fixture.componentRef.setInput('targetLanguage', 'es');
      fixture.componentRef.setInput('sourceLanguage', 'en');
      fixture.detectChanges();

      expect(suggestionService.suggest).toHaveBeenCalledWith(
        { language: 'en', fields: { name: 'Existing', bio: 'Desc' } },
        'es',
      );
      expect(fixture.componentInstance.loading()).toBe(true);

      resolveSuggest({ name: 'Existente', bio: 'Desc es' });
      await settle();
      fixture.detectChanges();

      expect(fixture.componentInstance.loading()).toBe(false);
      expect(fixture.componentInstance.form.controls.name.value).toBe('Existente');
    });

    it('does not request a suggestion when editing an already-translated language', () => {
      const existing = existingPublicFigure();
      const fixture = TestBed.createComponent(PublicFigureFormDrawer);
      fixture.componentRef.setInput('publicFigure', existing);
      fixture.componentRef.setInput('targetLanguage', 'en');
      fixture.detectChanges();

      expect(suggestionService.suggest).not.toHaveBeenCalled();
    });
  });

  it('shows the working-language indicator', () => {
    language.setLanguage('es');
    const fixture = createFixture('es');

    expect(fixture.nativeElement.textContent).toContain(
      language.t().publicFigures.publicFigureForm.workingLanguageLabel('Español'),
    );
  });

  it('does not call the service on Cancel', () => {
    const fixture = createFixture();
    const component = fixture.componentInstance;
    let cancelled = false;
    component.cancelled.subscribe(() => (cancelled = true));

    component.form.controls.name.setValue('Should not be saved');
    fixture.detectChanges();
    buttons(fixture).cancel.click();

    expect(service.publicFigures()).toHaveLength(0);
    expect(cancelled).toBe(true);
  });
});

import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { ResourceCard } from './resource-card';
import { ResourceService } from '../../services/resource.service';
import { LanguageService } from '../../../../core/i18n/language.service';
import { Resource } from '../../models/resource.model';
import { FakeResourceService, makeResource } from '../../testing/fake-resource-service';

describe('ResourceCard', () => {
  let service: FakeResourceService;
  let language: LanguageService;
  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    service = new FakeResourceService();
    snackBarOpen = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: ResourceService, useValue: service },
        { provide: MatSnackBar, useValue: { open: snackBarOpen } },
      ],
    });
    language = TestBed.inject(LanguageService);
  });

  function createFixture(resource: Resource) {
    const fixture = TestBed.createComponent(ResourceCard);
    fixture.componentRef.setInput('resource', resource);
    fixture.detectChanges();
    return fixture;
  }

  function nutritionResource(): Resource {
    return makeResource({
      category: 'nutrition',
      slug: 'omega-3',
      sourceLinks: [],
      pdfUrls: [],
      images: [],
      translations: { en: { title: 'Omega 3', shortDescription: 'Good fats' } },
    } as Partial<Resource>);
  }

  function recipeResource(): Resource {
    return makeResource({
      category: 'recipes',
      slug: 'soup',
      preparationMinutes: 10,
      images: [{ url: 'https://example.com/soup.png' }],
      translations: { en: { title: 'Soup', shortDescription: 'Warm', ingredients: [], steps: [] } },
    } as unknown as Partial<Resource>);
  }

  it('shows a category icon placeholder for nutrition (no image field)', () => {
    const fixture = createFixture(nutritionResource());

    expect(
      fixture.nativeElement.querySelector('[data-testid="thumbnail-placeholder"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });

  it('shows the first gallery photo as the thumbnail for a recipe', () => {
    const fixture = createFixture(recipeResource());

    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.src).toBe('https://example.com/soup.png');
  });

  it('says in which translated languages the phone app hides the item', () => {
    const hidden = (resource: Resource) =>
      createFixture(resource).nativeElement.querySelector('[data-testid="hidden-languages"]');
    const text = { title: 'T', shortDescription: 'S' };
    const book = (externalUrls?: object) =>
      makeResource({
        category: 'books',
        externalUrl: 'https://example.com',
        externalUrls,
        translations: { es: text, en: text },
      } as Partial<Resource>);

    expect(hidden(book())).toBeNull();
    expect(hidden(book({ es: 'https://example.com', en: 'https://example.com' }))).toBeNull();
    expect(hidden(book({ es: 'https://example.com' }))?.textContent).toContain('English');
  });

  it('shows the sensitive content label only on an item that has the flag', () => {
    const label = (resource: Resource) =>
      createFixture(resource).nativeElement.querySelector(
        '[data-testid="sensitive-content-label"]',
      ) as HTMLElement | null;

    expect(label(nutritionResource())).toBeNull();
    expect(label({ ...nutritionResource(), sensitiveContent: true })?.textContent).toContain(
      language.t().resources.sensitiveContentLabel,
    );
  });

  describe('move buttons', () => {
    function button(fixture: ReturnType<typeof createFixture>, name: string) {
      return fixture.nativeElement.querySelector(
        `[data-testid="move-${name}-button"]`,
      ) as HTMLButtonElement;
    }

    it('asks to move the item to the top, up and down', () => {
      const fixture = createFixture(nutritionResource());
      const top = vi.fn();
      const up = vi.fn();
      const down = vi.fn();
      fixture.componentInstance.moveToTopRequested.subscribe(top);
      fixture.componentInstance.moveUpRequested.subscribe(up);
      fixture.componentInstance.moveDownRequested.subscribe(down);

      button(fixture, 'to-top').click();
      button(fixture, 'up').click();
      button(fixture, 'down').click();

      expect(top).toHaveBeenCalledTimes(1);
      expect(up).toHaveBeenCalledTimes(1);
      expect(down).toHaveBeenCalledTimes(1);
    });

    it('names the item in each button', () => {
      const item = nutritionResource();
      const fixture = createFixture(item);

      for (const name of ['to-top', 'up', 'down']) {
        expect(button(fixture, name).getAttribute('aria-label')).toContain(item.slug);
      }
    });

    it('disables the moves that are not possible for the first and the last item', () => {
      const fixture = createFixture(nutritionResource());
      const disabled = () => ['to-top', 'up', 'down'].map((name) => button(fixture, name).disabled);

      fixture.componentRef.setInput('isFirst', true);
      fixture.detectChanges();
      expect(disabled()).toEqual([true, true, false]);

      fixture.componentRef.setInput('isFirst', false);
      fixture.componentRef.setInput('isLast', true);
      fixture.detectChanges();
      expect(disabled()).toEqual([false, false, true]);
    });
  });

  it('shows the status badge', () => {
    const fixture = createFixture(nutritionResource());

    expect(
      fixture.nativeElement.querySelector('[data-testid="status-badge"]')?.textContent?.trim(),
    ).toBe('Draft');
  });

  it('toggles publish/pause via the service', async () => {
    const resource = nutritionResource();
    const fixture = createFixture(resource);

    (
      fixture.nativeElement.querySelector(
        `[data-testid="status-action-${resource.slug}"]`,
      ) as HTMLButtonElement
    ).click();
    await Promise.resolve();

    expect(service.publish).toHaveBeenCalledWith(resource.id);
  });

  it('shows an error notice when the status action fails', async () => {
    service.publish.mockRejectedValueOnce(new Error('network error'));
    const resource = nutritionResource();
    const fixture = createFixture(resource);

    (
      fixture.nativeElement.querySelector(
        `[data-testid="status-action-${resource.slug}"]`,
      ) as HTMLButtonElement
    ).click();
    await Promise.resolve();
    await Promise.resolve();

    expect(snackBarOpen).toHaveBeenCalled();
  });

  it('shows a drag handle', () => {
    const fixture = createFixture(nutritionResource());

    expect(fixture.nativeElement.querySelector('[data-testid="drag-handle"]')).not.toBeNull();
  });

  it('emits editRequested when the edit button is clicked', () => {
    const resource = nutritionResource();
    const fixture = createFixture(resource);
    const editRequested = vi.fn();
    fixture.componentInstance.editRequested.subscribe(editRequested);

    (
      fixture.nativeElement.querySelector('[data-testid="edit-button"]') as HTMLButtonElement
    ).click();

    expect(editRequested).toHaveBeenCalledWith({
      resource,
      targetLanguage: 'en',
      staleSourceLanguage: undefined,
    });
  });

  it('removes a translation via the confirm dialog, same as guide', async () => {
    const resource = nutritionResource();
    const fixture = createFixture(resource);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(true) } as ReturnType<
      MatDialog['open']
    >);

    fixture.componentInstance['onLanguageRemoved']('es');
    await Promise.resolve();

    expect(service.removeTranslation).toHaveBeenCalledWith(resource.id, 'es');
  });

  it('emits selectionToggled when the checkbox is toggled', () => {
    const resource = nutritionResource();
    const fixture = createFixture(resource);
    const selectionToggled = vi.fn();
    fixture.componentInstance.selectionToggled.subscribe(selectionToggled);

    (
      fixture.nativeElement.querySelector(
        '[data-testid="select-checkbox"] input',
      ) as HTMLInputElement
    ).click();

    expect(selectionToggled).toHaveBeenCalled();
  });

  it('shows the status in the interface language', () => {
    language.setLanguage('es');

    const fixture = createFixture({ ...nutritionResource(), status: 'published' });

    expect(
      fixture.nativeElement.querySelector('[data-testid="status-badge"]')?.textContent?.trim(),
    ).toBe('Publicado');
  });
});

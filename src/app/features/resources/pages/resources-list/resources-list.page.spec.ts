import { TestBed } from '@angular/core/testing';
import { CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { ResourcesListPage } from './resources-list.page';
import { ResourceService } from '../../services/resource.service';
import { TranslationSuggestionService } from '../../../../shared/services/translation-suggestion.service';
import { LanguageService } from '../../../../core/i18n/language.service';
import { Resource, ResourceCategory } from '../../models/resource.model';
import { FakeResourceService, makeResource } from '../../testing/fake-resource-service';

describe('ResourcesListPage', () => {
  let service: FakeResourceService;

  beforeEach(() => {
    service = new FakeResourceService();
    TestBed.configureTestingModule({
      providers: [
        { provide: ResourceService, useValue: service },
        {
          provide: TranslationSuggestionService,
          useValue: { suggest: vi.fn(() => new Promise(() => {})) },
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    });
    TestBed.inject(LanguageService);
  });

  function createFixture() {
    const fixture = TestBed.createComponent(ResourcesListPage);
    fixture.detectChanges();
    return fixture;
  }

  function resourceFixture(category: ResourceCategory, slug: string, order = 0): Resource {
    const sharedFields: Record<string, unknown> = {
      nutrition: { sourceLinks: [], pdfUrls: [] },
      recipes: { preparationMinutes: 10 },
      books: { bookType: 'ethics', externalUrl: 'https://example.com' },
      multimedia: { mediaType: 'podcast', externalUrl: 'https://example.com' },
      apps: {},
      games: { externalUrl: 'https://example.com', platforms: [] },
    }[category]!;
    return makeResource({
      category,
      slug,
      order,
      images: [],
      translations: { en: { title: slug, shortDescription: '' } },
      ...sharedFields,
    } as Partial<Resource>);
  }

  it('keeps the keyboard focus on the item after a move', async () => {
    service.seed(['a', 'b', 'c'].map((slug, i) => resourceFixture('nutrition', slug, i)));
    const fixture = createFixture();
    document.body.append(fixture.nativeElement);
    const find = (name: string, slug: string) =>
      [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
          `[data-testid="move-${name}-button"]`,
        ),
      ].find((button) => button.getAttribute('aria-label')!.includes(` ${slug} `))!;

    find('up', 'c').focus();
    find('up', 'c').click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(find('up', 'c'));

    // It is the first one now, so "up" is off and the focus goes to the next button that works.
    find('up', 'c').click();
    await fixture.whenStable();
    expect(find('up', 'c').disabled).toBe(true);
    expect(document.activeElement).toBe(find('down', 'c'));
    fixture.nativeElement.remove();
  });

  it('shows an empty-category state for each category with no resources', () => {
    const fixture = createFixture();

    expect(fixture.nativeElement.querySelectorAll('[data-testid^="empty-category-"]').length).toBe(
      5,
    );
  });

  it('groups resources into their category section', () => {
    service.seed([resourceFixture('nutrition', 'omega-3'), resourceFixture('recipes', 'soup')]);
    const fixture = createFixture();

    expect(
      fixture.nativeElement.querySelector('[data-testid="category-section-nutrition"]')
        ?.textContent,
    ).toContain('omega-3');
    expect(
      fixture.nativeElement.querySelector('[data-testid="category-section-recipes"]')?.textContent,
    ).toContain('soup');
  });

  it('filters to a single category when a filter option is selected', () => {
    service.seed([resourceFixture('nutrition', 'omega-3'), resourceFixture('recipes', 'soup')]);
    const fixture = createFixture();

    fixture.componentInstance['activeFilter'].set('nutrition');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="category-section-nutrition"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="category-section-recipes"]'),
    ).toBeNull();
  });

  it('has a filter that shows only the games', () => {
    service.seed([resourceFixture('games', 'a-game'), resourceFixture('apps', 'an-app')]);
    const fixture = createFixture();
    const native = fixture.nativeElement as HTMLElement;

    (native.querySelector('[data-testid="filter-games"] button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(native.querySelector('[data-testid="category-section-games"]')?.textContent).toContain(
      'a-game',
    );
    expect(native.querySelector('[data-testid="category-section-apps"]')).toBeNull();
  });

  it('shows the old recipes category only while an item has it, and never offers to add one', () => {
    const fixture = createFixture();
    const find = (id: string) => fixture.nativeElement.querySelector(`[data-testid="${id}"]`);

    expect(find('category-section-books')).not.toBeNull();
    expect(find('category-section-recipes')).toBeNull();
    expect(find('filter-recipes')).toBeNull();

    service.seed([resourceFixture('recipes', 'soup')]);
    fixture.detectChanges();

    expect(find('category-section-recipes')).not.toBeNull();
    expect(find('filter-recipes')).not.toBeNull();
    expect(find('add-recipes-button')).toBeNull();
    expect(find('add-books-button')).not.toBeNull();
  });

  it('opens the drawer with the category locked when an "add" button is clicked', () => {
    const fixture = createFixture();

    (
      fixture.nativeElement.querySelector(
        '[data-testid="add-nutrition-button"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    const drawer = fixture.nativeElement.querySelector('app-resource-form-drawer');
    expect(drawer).not.toBeNull();
    expect(fixture.componentInstance['drawerContext']()).toEqual({
      mode: 'create',
      category: 'nutrition',
    });
  });

  it('reorders resources within a category via drag-and-drop without touching other categories', async () => {
    const a = resourceFixture('nutrition', 'a', 0);
    const b = resourceFixture('nutrition', 'b', 1);
    const c = resourceFixture('nutrition', 'c', 2);
    const recipe = resourceFixture('recipes', 'a-recipe', 0);
    service.seed([a, b, c, recipe]);
    const fixture = createFixture();

    const event = {
      previousIndex: 0,
      currentIndex: 2,
      container: { data: [a, b, c] as Resource[] },
    } as unknown as CdkDragDrop<Resource[]>;
    fixture.componentInstance.onDrop('nutrition', event);
    await new Promise((resolve) => setTimeout(resolve));

    const bySlug = new Map(service.resources().map((r) => [r.slug, r.order]));
    expect(bySlug.get('b')).toBe(0);
    expect(bySlug.get('c')).toBe(1);
    expect(bySlug.get('a')).toBe(2);
    expect(bySlug.get(recipe.slug)).toBe(0);
  });

  it.each([
    ['to-top', 'c', ['c', 'a', 'b']],
    ['up', 'c', ['a', 'c', 'b']],
    ['down', 'a', ['b', 'a', 'c']],
  ])(
    'moves an item with the move-%s button, only inside its own group',
    async (name, slug, order) => {
      const items = ['a', 'b', 'c'].map((s, i) => resourceFixture('nutrition', s, i));
      service.seed([...items, resourceFixture('recipes', 'other', 0)]);
      const fixture = createFixture();
      const buttons = fixture.nativeElement.querySelectorAll(
        `[data-testid="move-${name}-button"]`,
      ) as NodeListOf<HTMLButtonElement>;
      const button = [...buttons].find((b) => b.getAttribute('aria-label')!.includes(` ${slug} `))!;

      button.click();
      await new Promise((resolve) => setTimeout(resolve));

      const moved = service.resources().filter((x) => x.slug !== 'other');
      expect(moved.sort((x, y) => x.order - y.order).map((x) => x.slug)).toEqual(order);
      expect(service.resources().find((x) => x.slug === 'other')!.order).toBe(0);
    },
  );

  it('closes the drawer when the form emits saved', () => {
    const fixture = createFixture();
    (
      fixture.nativeElement.querySelector(
        '[data-testid="add-nutrition-button"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    fixture.componentInstance['onSaved']();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-resource-form-drawer')).toBeNull();
  });

  describe('bulk selection', () => {
    it('deletes the selected resources via the service after confirming', async () => {
      const a = resourceFixture('nutrition', 'a');
      service.seed([a]);
      const fixture = createFixture();
      const dialog = TestBed.inject(MatDialog);
      vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(true) } as ReturnType<
        MatDialog['open']
      >);

      fixture.componentInstance['toggleSelection'](a.id);
      fixture.componentInstance['requestBulkDelete']();
      await new Promise((resolve) => setTimeout(resolve));

      expect(service.delete).toHaveBeenCalledWith(a.id);
      expect(fixture.componentInstance['selectedCount']()).toBe(0);
    });

    it('does not delete when the confirm dialog is cancelled', () => {
      const a = resourceFixture('nutrition', 'a');
      service.seed([a]);
      const fixture = createFixture();
      const dialog = TestBed.inject(MatDialog);
      vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(false) } as ReturnType<
        MatDialog['open']
      >);

      fixture.componentInstance['toggleSelection'](a.id);
      fixture.componentInstance['requestBulkDelete']();

      expect(service.delete).not.toHaveBeenCalled();
    });
  });
});

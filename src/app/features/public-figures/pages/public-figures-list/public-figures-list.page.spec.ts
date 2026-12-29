import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { PublicFiguresListPage } from './public-figures-list.page';
import { PublicFigureService } from '../../services/public-figure.service';
import {
  PublicFigure,
  PublicFigureStatus,
  PublicFigureGroup,
} from '../../models/public-figure.model';
import { TranslationSuggestionService } from '../../../../shared/services/translation-suggestion.service';
import { LanguageService } from '../../../../core/i18n/language.service';
import {
  FakePublicFigureService,
  makePublicFigure,
} from '../../testing/fake-public-figure-service';

class FakeIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = '';
  readonly thresholds: ReadonlyArray<number> = [];

  disconnect = vi.fn();
  observe = vi.fn();
  unobserve = vi.fn();
  takeRecords = vi.fn(() => []);

  constructor(
    public callback: IntersectionObserverCallback,
    public options?: IntersectionObserverInit,
  ) {}
}

describe('PublicFiguresListPage', () => {
  let service: FakePublicFigureService;
  let language: LanguageService;

  beforeEach(() => {
    localStorage.clear();
    global.IntersectionObserver =
      FakeIntersectionObserver as unknown as typeof IntersectionObserver;
    service = new FakePublicFigureService();
    TestBed.configureTestingModule({
      providers: [
        { provide: PublicFigureService, useValue: service },
        {
          provide: TranslationSuggestionService,
          useValue: { suggest: vi.fn(() => new Promise(() => {})) },
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    });
    language = TestBed.inject(LanguageService);
  });

  function createFixture() {
    const fixture = TestBed.createComponent(PublicFiguresListPage);
    fixture.detectChanges();
    return fixture;
  }

  function figureFixture(
    group: PublicFigureGroup,
    slug: string,
    order: number,
    status: PublicFigureStatus = 'draft',
  ): PublicFigure {
    return makePublicFigure({
      group,
      slug,
      order,
      status,
      translations: { en: { name: slug, bio: '' } },
    });
  }

  it('keeps the keyboard focus on the item after a move', async () => {
    service.seed(['a', 'b', 'c'].map((slug, i) => figureFixture('creator', slug, i)));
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

  it('shows an empty state when there are no publicFigures', () => {
    const fixture = createFixture();

    expect(fixture.nativeElement.querySelector('[data-testid="empty-state"]')).not.toBeNull();
  });

  it('lists publicFigures sorted by order', () => {
    service.seed([figureFixture('creator', 'first', 0), figureFixture('activist', 'second', 1)]);
    const fixture = createFixture();

    const names = Array.from(
      fixture.nativeElement.querySelectorAll('[data-testid="public-figure-name"]'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(names).toEqual(['first', 'second']);
  });

  it('filters to a single group when a filter option is selected', () => {
    service.seed([
      figureFixture('creator', 'a-creator', 0),
      figureFixture('activist', 'an-activist', 1),
    ]);
    const fixture = createFixture();

    fixture.componentInstance['activeFilter'].set('activist');
    fixture.detectChanges();

    const names = Array.from(
      fixture.nativeElement.querySelectorAll('[data-testid="public-figure-name"]'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(names).toEqual(['an-activist']);
  });

  it('filters to a single status when a status filter option is selected', () => {
    service.seed([
      figureFixture('creator', 'a-draft', 0, 'draft'),
      figureFixture('activist', 'a-published', 1, 'published'),
    ]);
    const fixture = createFixture();

    fixture.componentInstance['statusFilter'].set('published');
    fixture.detectChanges();

    const names = Array.from(
      fixture.nativeElement.querySelectorAll('[data-testid="public-figure-name"]'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(names).toEqual(['a-published']);
  });

  it('combines the group and status filters', () => {
    service.seed([
      figureFixture('activist', 'activist-draft', 0, 'draft'),
      figureFixture('activist', 'activist-published', 1, 'published'),
      figureFixture('creator', 'creator-published', 2, 'published'),
    ]);
    const fixture = createFixture();

    fixture.componentInstance['activeFilter'].set('activist');
    fixture.componentInstance['statusFilter'].set('published');
    fixture.detectChanges();

    const names = Array.from(
      fixture.nativeElement.querySelectorAll('[data-testid="public-figure-name"]'),
    ).map((el) => (el as HTMLElement).textContent?.trim());
    expect(names).toEqual(['activist-published']);
  });

  it('opens the drawer in create mode with no locked group when "+ Agregar" is clicked', () => {
    const fixture = createFixture();

    (
      fixture.nativeElement.querySelector('[data-testid="add-button"]') as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    const drawer = fixture.nativeElement.querySelector('app-public-figure-form-drawer');
    expect(drawer).not.toBeNull();
    expect(fixture.componentInstance['drawerContext']()).toEqual({ mode: 'create' });
  });

  it('closes the drawer when the form emits saved', () => {
    const fixture = createFixture();
    (
      fixture.nativeElement.querySelector('[data-testid="add-button"]') as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    fixture.componentInstance['onSaved']();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-public-figure-form-drawer')).toBeNull();
  });

  it('binds the rendered drop list data to the currently visible publicFigures', () => {
    service.seed([figureFixture('creator', 'a', 0), figureFixture('activist', 'b', 1)]);
    const fixture = createFixture();

    const dropList = fixture.debugElement
      .query(By.directive(CdkDropList))
      .injector.get(CdkDropList);

    expect(dropList.data).toEqual(service.publicFigures());
  });

  it('reorders publicFigures through the service when a drop occurs while unfiltered', async () => {
    const a = figureFixture('creator', 'a', 0);
    const b = figureFixture('activist', 'b', 1);
    const c = figureFixture('athlete', 'c', 2);
    service.seed([a, b, c]);
    const fixture = createFixture();
    const component = fixture.componentInstance;

    const figures: PublicFigure[] = service.publicFigures();
    component.onDrop({
      previousIndex: 0,
      currentIndex: 2,
      container: { data: figures },
    } as CdkDragDrop<PublicFigure[]>);
    await new Promise((resolve) => setTimeout(resolve));

    expect(service.publicFigures().map((o) => o.slug)).toEqual([b.slug, c.slug, a.slug]);
  });

  it('disables the drop list when a specific group filter is active', () => {
    service.seed([figureFixture('creator', 'a', 0), figureFixture('activist', 'b', 1)]);
    const fixture = createFixture();

    fixture.componentInstance['activeFilter'].set('activist');
    fixture.detectChanges();

    const dropList = fixture.debugElement
      .query(By.directive(CdkDropList))
      .injector.get(CdkDropList);
    expect(dropList.disabled).toBe(true);
  });

  it('disables the drop list when a specific status filter is active', () => {
    service.seed([
      figureFixture('creator', 'a', 0, 'draft'),
      figureFixture('activist', 'b', 1, 'published'),
    ]);
    const fixture = createFixture();

    fixture.componentInstance['statusFilter'].set('published');
    fixture.detectChanges();

    const dropList = fixture.debugElement
      .query(By.directive(CdkDropList))
      .injector.get(CdkDropList);
    expect(dropList.disabled).toBe(true);
  });

  it('keeps the drop list enabled when both filters are "all"', () => {
    service.seed([figureFixture('creator', 'a', 0)]);
    const fixture = createFixture();

    const dropList = fixture.debugElement
      .query(By.directive(CdkDropList))
      .injector.get(CdkDropList);
    expect(dropList.disabled).toBe(false);
  });

  it('shows the working-language indicator using the current UI language', () => {
    language.setLanguage('es');
    const fixture = createFixture();

    expect(fixture.nativeElement.querySelector('h1')?.textContent?.trim()).toBe(
      language.t().publicFigures.publicFiguresList.heading,
    );
  });

  describe('move-to-top / move-up / move-down', () => {
    it('moves a middle publicFigure to the top through the service', async () => {
      const a = figureFixture('creator', 'a', 0);
      const b = figureFixture('activist', 'b', 1);
      const c = figureFixture('athlete', 'c', 2);
      service.seed([a, b, c]);
      const fixture = createFixture();

      fixture.componentInstance['onMoveToTop'](b.id);
      await new Promise((resolve) => setTimeout(resolve));

      expect(service.reorder).toHaveBeenCalledWith([b.id, a.id, c.id]);
    });

    it('moves a middle publicFigure up through the service', async () => {
      const a = figureFixture('creator', 'a', 0);
      const b = figureFixture('activist', 'b', 1);
      const c = figureFixture('athlete', 'c', 2);
      service.seed([a, b, c]);
      const fixture = createFixture();

      fixture.componentInstance['onMoveUp'](c.id);
      await new Promise((resolve) => setTimeout(resolve));

      expect(service.reorder).toHaveBeenCalledWith([a.id, c.id, b.id]);
    });

    it('moves a middle publicFigure down through the service', async () => {
      const a = figureFixture('creator', 'a', 0);
      const b = figureFixture('activist', 'b', 1);
      const c = figureFixture('athlete', 'c', 2);
      service.seed([a, b, c]);
      const fixture = createFixture();

      fixture.componentInstance['onMoveDown'](a.id);
      await new Promise((resolve) => setTimeout(resolve));

      expect(service.reorder).toHaveBeenCalledWith([b.id, a.id, c.id]);
    });
  });

  describe('infinite scroll', () => {
    function seedMany(count: number): PublicFigure[] {
      const figures = Array.from({ length: count }, (_, i) =>
        figureFixture('activist', `figure-${i.toString().padStart(3, '0')}`, i),
      );
      service.seed(figures);
      return figures;
    }

    it('renders only the first page of publicFigures initially', () => {
      seedMany(30);
      const fixture = createFixture();

      const cards = fixture.nativeElement.querySelectorAll('[data-testid="public-figure-name"]');
      expect(cards.length).toBe(24);
    });

    it('renders more publicFigures when onNearEnd is triggered', () => {
      seedMany(30);
      const fixture = createFixture();

      fixture.componentInstance['onNearEnd']();
      fixture.detectChanges();

      const cards = fixture.nativeElement.querySelectorAll('[data-testid="public-figure-name"]');
      expect(cards.length).toBe(30);
    });

    it('does not request more once every publicFigure is visible', () => {
      seedMany(10);
      const fixture = createFixture();

      expect(fixture.componentInstance['hasMore']()).toBe(false);
    });

    it('does not reset the visible window when the underlying data changes without a filter change', async () => {
      const figures = seedMany(30);
      const fixture = createFixture();

      fixture.componentInstance['onNearEnd']();
      fixture.detectChanges();
      expect(fixture.componentInstance['visibleCount']()).toBe(48);

      fixture.componentInstance['onMoveToTop'](figures[5].id);
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();

      expect(fixture.componentInstance['visibleCount']()).toBe(48);
    });

    it('resets the visible window when the group filter changes', () => {
      seedMany(30);
      const fixture = createFixture();

      fixture.componentInstance['onNearEnd']();
      fixture.detectChanges();
      expect(fixture.componentInstance['visibleCount']()).toBe(48);

      fixture.componentInstance['activeFilter'].set('activist');
      fixture.detectChanges();

      expect(fixture.componentInstance['visibleCount']()).toBe(24);
    });

    it('resets the visible window when the status filter changes', () => {
      seedMany(30);
      const fixture = createFixture();

      fixture.componentInstance['onNearEnd']();
      fixture.detectChanges();
      expect(fixture.componentInstance['visibleCount']()).toBe(48);

      fixture.componentInstance['statusFilter'].set('draft');
      fixture.detectChanges();

      expect(fixture.componentInstance['visibleCount']()).toBe(24);
    });
  });

  describe('bulk selection', () => {
    it('deletes the selected publicFigures via the service after confirming', async () => {
      const a = figureFixture('creator', 'a', 0);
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
      const a = figureFixture('creator', 'a', 0);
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

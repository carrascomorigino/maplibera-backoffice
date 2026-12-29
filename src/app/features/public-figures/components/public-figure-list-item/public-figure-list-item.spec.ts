import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { PublicFigureListItem } from './public-figure-list-item';
import { PublicFigureService } from '../../services/public-figure.service';
import { LanguageService } from '../../../../core/i18n/language.service';
import { PublicFigure } from '../../models/public-figure.model';
import {
  FakePublicFigureService,
  makePublicFigure,
} from '../../testing/fake-public-figure-service';

describe('PublicFigureListItem', () => {
  let service: FakePublicFigureService;
  let language: LanguageService;

  beforeEach(() => {
    localStorage.clear();
    service = new FakePublicFigureService();
    TestBed.configureTestingModule({
      providers: [
        { provide: PublicFigureService, useValue: service },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    });
    language = TestBed.inject(LanguageService);
    language.setLanguage('en');
  });

  function createFixture(publicFigure: PublicFigure, overrides: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(PublicFigureListItem);
    fixture.componentRef.setInput('publicFigure', publicFigure);
    for (const [key, value] of Object.entries(overrides)) {
      fixture.componentRef.setInput(key, value);
    }
    fixture.detectChanges();
    return fixture;
  }

  it('shows a drag handle', () => {
    const fixture = createFixture(makePublicFigure({ slug: 'group' }));

    expect(fixture.nativeElement.querySelector('[data-testid="drag-handle"]')).not.toBeNull();
  });

  it('renders the image carousel when the publicFigure has images', () => {
    const fixture = createFixture(
      makePublicFigure({ slug: 'group', images: [{ url: 'https://example.com/a.png' }] }),
    );

    expect(fixture.nativeElement.querySelector('app-image-carousel')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="photo-placeholder"]')).toBeNull();
  });

  it('shows a placeholder when the publicFigure has no images', () => {
    const fixture = createFixture(makePublicFigure({ slug: 'group', images: [] }));

    expect(fixture.nativeElement.querySelector('[data-testid="photo-placeholder"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-image-carousel')).toBeNull();
  });

  it('emits moveToTopRequested when the move-to-top button is clicked', () => {
    const fixture = createFixture(makePublicFigure({ slug: 'group' }));
    const moveToTopRequested = vi.fn();
    fixture.componentInstance.moveToTopRequested.subscribe(moveToTopRequested);

    (
      fixture.nativeElement.querySelector('[data-testid="move-to-top-button"]') as HTMLButtonElement
    ).click();

    expect(moveToTopRequested).toHaveBeenCalled();
  });

  it('emits moveUpRequested when the move-up button is clicked', () => {
    const fixture = createFixture(makePublicFigure({ slug: 'group' }));
    const moveUpRequested = vi.fn();
    fixture.componentInstance.moveUpRequested.subscribe(moveUpRequested);

    (
      fixture.nativeElement.querySelector('[data-testid="move-up-button"]') as HTMLButtonElement
    ).click();

    expect(moveUpRequested).toHaveBeenCalled();
  });

  it('emits moveDownRequested when the move-down button is clicked', () => {
    const fixture = createFixture(makePublicFigure({ slug: 'group' }));
    const moveDownRequested = vi.fn();
    fixture.componentInstance.moveDownRequested.subscribe(moveDownRequested);

    (
      fixture.nativeElement.querySelector('[data-testid="move-down-button"]') as HTMLButtonElement
    ).click();

    expect(moveDownRequested).toHaveBeenCalled();
  });

  it('disables the top/up buttons when isFirst is true', () => {
    const fixture = createFixture(makePublicFigure({ slug: 'group' }), { isFirst: true });

    expect(
      (
        fixture.nativeElement.querySelector(
          '[data-testid="move-to-top-button"]',
        ) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(
      (fixture.nativeElement.querySelector('[data-testid="move-up-button"]') as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (fixture.nativeElement.querySelector('[data-testid="move-down-button"]') as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });

  it('disables the down button when isLast is true', () => {
    const fixture = createFixture(makePublicFigure({ slug: 'group' }), { isLast: true });

    expect(
      (fixture.nativeElement.querySelector('[data-testid="move-down-button"]') as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('disables all move buttons when reorderingDisabled is true', () => {
    const fixture = createFixture(makePublicFigure({ slug: 'group' }), {
      reorderingDisabled: true,
    });

    expect(
      (
        fixture.nativeElement.querySelector(
          '[data-testid="move-to-top-button"]',
        ) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(
      (fixture.nativeElement.querySelector('[data-testid="move-up-button"]') as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (fixture.nativeElement.querySelector('[data-testid="move-down-button"]') as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it('shows the source with its date as a link', () => {
    const fixture = createFixture(
      makePublicFigure({ sourceUrl: 'https://example.com/proof', sourceDate: '2025-11-02' }),
    );

    const link = fixture.nativeElement.querySelector(
      '[data-testid="source-link"]',
    ) as HTMLAnchorElement;
    expect(link.getAttribute('href')).toBe('https://example.com/proof');
    expect(link.textContent).toContain('2025-11-02');
  });

  it('shows the group and the country, and hides the country when there is none', () => {
    const withCountry = createFixture(makePublicFigure({ group: 'athlete', countryCode: 'PE' }));
    const native = withCountry.nativeElement as HTMLElement;
    expect(native.querySelector('[data-testid="group-badge"]')?.textContent?.trim()).toBe(
      language.t().publicFigures.groups.athlete,
    );
    expect(native.querySelector('[data-testid="country-badge"]')?.textContent?.trim()).toBe('Peru');

    const without = createFixture(makePublicFigure());
    expect(without.nativeElement.querySelector('[data-testid="country-badge"]')).toBeNull();
  });

  it('shows one labelled link per social network that has a value', () => {
    const fixture = createFixture(
      makePublicFigure({
        socialLinks: { youtube: 'https://youtube.com/@a', twitch: 'https://twitch.tv/a' },
      }),
    );

    const links = Array.from(
      fixture.nativeElement.querySelectorAll('[data-testid^="social-link-"]'),
    ).map((el) => (el as HTMLElement).getAttribute('aria-label'));
    expect(links).toEqual(['YouTube', 'Twitch']);
  });

  it('shows the status in the interface language', () => {
    language.setLanguage('es');

    const fixture = createFixture(makePublicFigure({ slug: 'group', status: 'published' }));

    expect(
      fixture.nativeElement.querySelector('[data-testid="status-badge"]')?.textContent?.trim(),
    ).toBe('Publicado');
  });
});

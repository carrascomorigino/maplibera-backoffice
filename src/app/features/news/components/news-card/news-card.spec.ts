import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { NewsCard } from './news-card';
import { NewsItemService } from '../../services/news-item.service';
import { LanguageService } from '../../../../core/i18n/language.service';
import { NewsItem } from '../../models/news-item.model';
import { FakeNewsItemService, makeNewsItem } from '../../testing/fake-news-item-service';
import { TODAY } from '../../../../shared/utils/today';

describe('NewsCard', () => {
  let service: FakeNewsItemService;
  let language: LanguageService;
  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    service = new FakeNewsItemService();
    snackBarOpen = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: NewsItemService, useValue: service },
        { provide: MatSnackBar, useValue: { open: snackBarOpen } },
        { provide: TODAY, useValue: () => '2026-12-23' },
      ],
    });
    language = TestBed.inject(LanguageService);
  });

  function createFixture(item: NewsItem) {
    const fixture = TestBed.createComponent(NewsCard);
    fixture.componentRef.setInput('item', item);
    fixture.detectChanges();
    return fixture;
  }

  function newsItem(): NewsItem {
    return makeNewsItem({
      category: 'news',
      slug: 'new-visitor-center',
      images: [{ url: 'https://example.com/banner.jpg' }],
      publishedAt: '2026-08-01',
      translations: {
        en: { title: 'New visitor center', subtitle: 'Now open', description: 'Details' },
      },
    });
  }

  function eventItem(): NewsItem {
    return makeNewsItem({
      category: 'event',
      slug: 'summer-festival',
      images: [{ url: 'https://example.com/festival.jpg' }],
      publishedAt: '2026-07-01',
      eventDate: '2026-08-15',
      translations: {
        en: { title: 'Summer festival', subtitle: 'Join us', description: 'Details' },
      },
    });
  }

  it('shows the banner image', () => {
    const fixture = createFixture(newsItem());

    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img).not.toBeNull();
    expect(img.src).toBe('https://example.com/banner.jpg');
  });

  it('shows the status badge', () => {
    const fixture = createFixture(newsItem());

    expect(
      fixture.nativeElement.querySelector('[data-testid="status-badge"]')?.textContent?.trim(),
    ).toBe('Draft');
  });

  it('shows the category badge for news', () => {
    const fixture = createFixture(newsItem());

    expect(
      fixture.nativeElement.querySelector('[data-testid="category-badge"]')?.textContent?.trim(),
    ).toBe(language.t().news.newsList.categoryBadgeNews);
  });

  it('shows the category badge and event date for an event', () => {
    const fixture = createFixture(eventItem());

    expect(
      fixture.nativeElement.querySelector('[data-testid="category-badge"]')?.textContent?.trim(),
    ).toBe(language.t().news.newsList.categoryBadgeEvent);
    expect(fixture.nativeElement.querySelector('[data-testid="event-date"]')).not.toBeNull();
  });

  it('does not show an event date for a news item', () => {
    const fixture = createFixture(newsItem());

    expect(fixture.nativeElement.querySelector('[data-testid="event-date"]')).toBeNull();
  });

  it('shows the worldwide availability when no countries are set', () => {
    const fixture = createFixture(newsItem());

    expect(
      fixture.nativeElement
        .querySelector('[data-testid="country-availability-indicator"]')
        ?.textContent?.trim(),
    ).toBe(
      language
        .t()
        .news.newsList.countryAvailabilityIndicator(
          language.t().news.newsList.countryAvailabilityWorldwide,
        ),
    );
  });

  it('shows the localized country names when countries are set', () => {
    language.setLanguage('en');
    const fixture = createFixture({ ...eventItem(), availableCountries: ['PE', 'GB'] });

    expect(
      fixture.nativeElement
        .querySelector('[data-testid="country-availability-indicator"]')
        ?.textContent?.trim(),
    ).toBe(language.t().news.newsList.countryAvailabilityIndicator('Peru, United Kingdom'));
  });

  it('has no drag handle', () => {
    const fixture = createFixture(newsItem());

    expect(fixture.nativeElement.querySelector('[data-testid="drag-handle"]')).toBeNull();
  });

  it('toggles publish/pause via the service', async () => {
    const item = newsItem();
    const fixture = createFixture(item);

    (
      fixture.nativeElement.querySelector(
        `[data-testid="status-action-${item.slug}"]`,
      ) as HTMLButtonElement
    ).click();
    await Promise.resolve();

    expect(service.publish).toHaveBeenCalledWith(item.id);
  });

  it('shows an error notice when the status action fails', async () => {
    service.publish.mockRejectedValueOnce(new Error('network error'));
    const item = newsItem();
    const fixture = createFixture(item);

    (
      fixture.nativeElement.querySelector(
        `[data-testid="status-action-${item.slug}"]`,
      ) as HTMLButtonElement
    ).click();
    await Promise.resolve();
    await Promise.resolve();

    expect(snackBarOpen).toHaveBeenCalled();
  });

  it('emits editRequested when the edit button is clicked', () => {
    const item = newsItem();
    const fixture = createFixture(item);
    const editRequested = vi.fn();
    fixture.componentInstance.editRequested.subscribe(editRequested);

    (
      fixture.nativeElement.querySelector('[data-testid="edit-button"]') as HTMLButtonElement
    ).click();

    expect(editRequested).toHaveBeenCalledWith({
      item,
      targetLanguage: 'en',
      staleSourceLanguage: undefined,
    });
  });

  it('removes a translation via the confirm dialog, same as resources', async () => {
    const item = newsItem();
    const fixture = createFixture(item);
    const dialog = TestBed.inject(MatDialog);
    vi.spyOn(dialog, 'open').mockReturnValue({ afterClosed: () => of(true) } as ReturnType<
      MatDialog['open']
    >);

    fixture.componentInstance['onLanguageRemoved']('es');
    await Promise.resolve();

    expect(service.removeTranslation).toHaveBeenCalledWith(item.id, 'es');
  });

  it('emits selectionToggled when the checkbox is toggled', () => {
    const item = newsItem();
    const fixture = createFixture(item);
    const selectionToggled = vi.fn();
    fixture.componentInstance.selectionToggled.subscribe(selectionToggled);

    (
      fixture.nativeElement.querySelector(
        '[data-testid="select-checkbox"] input',
      ) as HTMLInputElement
    ).click();

    expect(selectionToggled).toHaveBeenCalled();
  });

  describe('past events', () => {
    function statusButton(fixture: ReturnType<typeof createFixture>, item: NewsItem) {
      return fixture.nativeElement.querySelector(
        `[data-testid="status-action-${item.slug}"]`,
      ) as HTMLButtonElement;
    }

    it('marks a past event and disables Publish', () => {
      const item = eventItem();
      const fixture = createFixture(item);

      expect(
        fixture.nativeElement
          .querySelector('[data-testid="past-event-badge"]')
          ?.textContent?.trim(),
      ).toBe(language.t().news.newsList.pastEventBadge);
      const button = statusButton(fixture, item);
      expect(button.getAttribute('aria-disabled')).toBe('true');
      expect(button.disabled).toBe(false); // stays focusable, so the hint can be read
      button.click();
      expect(service.publish).not.toHaveBeenCalled();
      const hint = fixture.nativeElement.querySelector('[data-testid="past-event-hint"]');
      expect(hint?.textContent?.trim()).toBe(language.t().news.newsList.pastEventHint);
      expect(button.getAttribute('aria-describedby')).toBe(hint?.id);
    });

    it('still lets a published past event be paused', () => {
      const item: NewsItem = { ...eventItem(), status: 'published' };
      const fixture = createFixture(item);

      const button = statusButton(fixture, item);
      expect(button.disabled).toBe(false);
      button.click();

      expect(service.pause).toHaveBeenCalledWith(item.id);
    });

    it('never changes the saved status by itself', () => {
      createFixture({ ...eventItem(), status: 'published' });

      expect(service.pause).not.toHaveBeenCalled();
    });

    it('leaves an event of today, a future event and news enabled', () => {
      for (const item of [
        { ...eventItem(), eventDate: '2026-12-23' },
        { ...eventItem(), eventDate: '2027-01-01' },
        newsItem(),
      ]) {
        const fixture = createFixture(item);

        expect(fixture.nativeElement.querySelector('[data-testid="past-event-badge"]')).toBeNull();
        expect(statusButton(fixture, item).getAttribute('aria-disabled')).not.toBe('true');
      }
    });
  });

  describe('busy lock', () => {
    it('shows no overlay and stays interactive while idle', () => {
      const fixture = createFixture(newsItem());

      expect(fixture.nativeElement.querySelector('[data-testid="busy-overlay"]')).toBeNull();
      expect(fixture.nativeElement.hasAttribute('inert')).toBe(false);
    });

    it('covers the card with an overlay and makes it inert while its item is saving', () => {
      const item = newsItem();
      const fixture = createFixture(item);

      service.pendingIds.set(new Set([item.id]));
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('[data-testid="busy-overlay"]')).not.toBeNull();
      expect(fixture.nativeElement.hasAttribute('inert')).toBe(true);
      expect(fixture.nativeElement.getAttribute('aria-busy')).toBe('true');
    });
  });

  it('shows the status in the interface language', () => {
    language.setLanguage('es');

    const fixture = createFixture({ ...newsItem(), status: 'published' });

    expect(
      fixture.nativeElement.querySelector('[data-testid="status-badge"]')?.textContent?.trim(),
    ).toBe('Publicado');
  });

  it('shows an icon in place of a picture when there is none', () => {
    const fixture = createFixture({ ...newsItem(), images: [] });
    const placeholder = fixture.nativeElement.querySelector('[data-testid="image-placeholder"]');

    expect(placeholder?.textContent?.trim()).toBe('newspaper');
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
  });
});

import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { LanguageService } from '../../../../core/i18n/language.service';
import { makeTrashedItem } from '../../../../shared/testing/fake-trash';
import { makeFakeContent } from '../../testing/provide-fake-content';
import { OldItemsDialog } from '../old-items-dialog/old-items-dialog';
import { OldItemsBanner } from './old-items-banner';

describe('OldItemsBanner', () => {
  let content: ReturnType<typeof makeFakeContent>;
  const closed = new Subject<void>();
  const open = vi.fn(() => ({ afterClosed: () => closed }));
  let main: HTMLElement;

  beforeEach(() => {
    open.mockClear();
    main = document.body.appendChild(document.createElement('main'));
    main.tabIndex = -1;
    content = makeFakeContent();
    TestBed.configureTestingModule({
      providers: [...content.providers, { provide: MatDialog, useValue: { open } }],
    });
  });

  afterEach(() => main.remove());

  async function render() {
    const fixture = TestBed.createComponent(OldItemsBanner);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return {
      fixture,
      query: (id: string) => root.querySelector<HTMLElement>(`[data-testid="${id}"]`),
    };
  }
  const labels = () => TestBed.inject(LanguageService).t().oldItems;

  it('shows nothing when there is nothing old', async () => {
    expect((await render()).query('old-items-banner')).toBeNull();
  });

  it('shows the number of old items and opens the list', async () => {
    content.news.trash.stored = [makeTrashedItem({ createdAt: '2026-01-01T12:00:00.000Z' })];
    const { query } = await render();

    expect(query('old-items-message')?.textContent?.trim()).toBe(labels().bannerMessage(1));
    expect(query('old-items-status')?.textContent?.trim()).toBe(labels().bannerMessage(1));
    query('old-items-review')!.click();

    expect(open).toHaveBeenCalledWith(OldItemsDialog, expect.anything());

    content.news.trash.items.set([]);
    closed.next();
    expect(document.activeElement).toBe(main);
  });

  it('says that the check failed, and can run it again', async () => {
    content.news.trash.load.mockRejectedValueOnce(new Error('offline'));
    const { fixture, query } = await render();
    expect(query('old-items-check-failed')).not.toBeNull();
    expect(query('old-items-status')?.textContent?.trim()).toBe(labels().checkFailedMessage);

    query('old-items-retry')!.click();
    await fixture.whenStable();

    expect(query('old-items-banner')).toBeNull();
    expect(query('old-items-status')?.textContent?.trim()).toBe('');
    expect(document.activeElement).toBe(main);
  });
});

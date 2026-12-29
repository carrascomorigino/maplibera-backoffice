import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { LanguageService } from '../../../../core/i18n/language.service';
import { TrashDialog } from '../../../../shared/components/trash-dialog/trash-dialog';
import { makeTrashedItem } from '../../../../shared/testing/fake-trash';
import { makeNewsItem } from '../../../news/testing/fake-news-item-service';
import { OldItemsService } from '../../services/old-items.service';
import { makeFakeContent } from '../../testing/provide-fake-content';
import { OldItemsDialog } from './old-items-dialog';

const OLD = '2026-07-01T12:00:00.000Z';

describe('OldItemsDialog', () => {
  let content: ReturnType<typeof makeFakeContent>;
  let confirmed: boolean;
  const openConfirm = vi.fn((..._args: unknown[]) => ({ afterClosed: () => of(confirmed) }));

  beforeEach(async () => {
    confirmed = true;
    openConfirm.mockClear();
    content = makeFakeContent();
    content.news.seed([
      makeNewsItem({ id: 'n', createdAt: OLD, translations: { en: draftText, es: draftText } }),
    ]);
    content.professionals.trash.stored = [
      makeTrashedItem({ id: 'p', createdAt: OLD, translations: { es: { name: 'Ana Ejemplo' } } }),
    ];
    TestBed.configureTestingModule({
      providers: [
        ...content.providers,
        provideRouter([]),
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    });
    // On the prototype: the dialog module that the component imports brings its own MatDialog.
    vi.spyOn(MatDialog.prototype, 'open').mockImplementation(openConfirm as never);
    await TestBed.inject(OldItemsService).check();
  });

  afterEach(() => vi.restoreAllMocks());
  const draftText = { title: 'Old draft', subtitle: '', description: '' };

  async function render() {
    const fixture = TestBed.createComponent(OldItemsDialog);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const all = (id: string) => [...root.querySelectorAll<HTMLElement>(`[data-testid="${id}"]`)];
    return { fixture, all };
  }
  const t = () => TestBed.inject(LanguageService).t();

  it('lists each item with its type, status and date, and a link to its page', async () => {
    const { all } = await render();

    const [draft, person] = all('old-item').map((row) => row.textContent);
    expect(draft).toContain('Old draft');
    expect(draft).toContain(t().dashboard.newsLabel);
    expect(draft).toContain('2026');
    expect(person).toContain('Ana Ejemplo');
    expect(person).toContain(t().oldItems.inTrashLabel);
    expect(all('old-item-open').map((link) => link.getAttribute('href'))).toEqual(['/news']);

    all('old-item-open-trash')[0].click();
    expect(openConfirm).toHaveBeenCalledWith(
      TrashDialog,
      expect.objectContaining({ data: { store: content.professionals.trash } }),
    );
  });

  it('deletes an old draft forever after the confirm step, and moves the focus on', async () => {
    const { fixture, all } = await render();

    all('old-item-delete')[0].click();
    await fixture.whenStable();

    expect(content.news.trash.deleteForever).toHaveBeenCalledWith('n');
    expect(all('old-item')).toHaveLength(1);
    expect(all('old-items-notice')[0].textContent?.trim()).toBe(
      t().trash.deletedForeverNotice('Old draft', 0),
    );
    expect(document.activeElement).toBe(all('old-item-open-trash')[0]);
  });

  it('changes nothing without the confirm step', async () => {
    confirmed = false;
    const { fixture, all } = await render();

    all('old-item-delete')[0].click();
    await fixture.whenStable();

    expect(openConfirm).toHaveBeenCalled();
    expect(content.news.delete).not.toHaveBeenCalled();
    expect(content.news.trash.deleteForever).not.toHaveBeenCalled();
  });

  it('says that nothing was deleted when the move to the trash fails', async () => {
    content.news.delete.mockRejectedValueOnce(new HttpErrorResponse({ status: 500 }));
    const { fixture, all } = await render();

    all('old-item-delete')[0].click();
    await fixture.whenStable();

    expect(all('old-items-error')[0].textContent?.trim()).toBe(t().oldItems.nothingDeletedError);
    expect(all('old-item')).toHaveLength(2);
  });

  it('keeps an item in the list when its deletion fails after the move to the trash', async () => {
    content.news.trash.deleteForever.mockImplementationOnce(async () => {
      content.news.trash.stored = [
        makeTrashedItem({
          id: 'n',
          createdAt: OLD,
          trashedAt: '2026-12-29T12:00:00.000Z',
          deletionStartedAt: '2026-12-29T12:00:00.000Z',
        }),
      ];
      throw new HttpErrorResponse({ status: 502 });
    });
    const { fixture, all } = await render();

    all('old-item-delete')[0].click();
    await fixture.whenStable();

    expect(all('old-items-error')[0].textContent?.trim()).toBe(t().trash.deleteForeverFailedError);
    expect(all('old-item')).toHaveLength(2);
    expect(all('old-item')[0].textContent).toContain(t().trash.deletionUnfinishedLabel);
  });
});

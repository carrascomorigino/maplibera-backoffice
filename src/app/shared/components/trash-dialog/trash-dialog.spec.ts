import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LanguageService } from '../../../core/i18n/language.service';
import { FakeTrash, makeTrashedItem } from '../../testing/fake-trash';
import { TrashDialog } from './trash-dialog';

describe('TrashDialog', () => {
  let store: FakeTrash;
  let snackBarOpen: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    store = new FakeTrash();
    snackBarOpen = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { store } },
        { provide: MatSnackBar, useValue: { open: snackBarOpen } },
        { provide: MatDialogRef, useValue: { close: vi.fn() } },
      ],
    });
  });

  async function createFixture() {
    const fixture = TestBed.createComponent(TrashDialog);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    return fixture;
  }

  const labels = () => TestBed.inject(LanguageService).t().trash;
  const query = (root: HTMLElement, id: string) =>
    root.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  const restoreButtons = (root: HTMLElement) =>
    root.querySelectorAll<HTMLButtonElement>('[data-testid="trash-restore"]');

  it('loads the trash and shows the title or the name of each item', async () => {
    store.stored = [
      makeTrashedItem({
        id: 'a',
        translations: { es: { title: 'Título' }, en: { title: 'Title' } },
      }),
      makeTrashedItem({ id: 'b', translations: { fr: { name: 'Nom' } } }),
      makeTrashedItem({ id: 'c', slug: 'only-slug', translations: {} }),
    ];

    const root = (await createFixture()).nativeElement as HTMLElement;

    const lang = TestBed.inject(LanguageService).language();
    const rows = [...root.querySelectorAll('[data-testid="trash-item"]')].map((r) => r.textContent);
    expect(rows[0]).toContain(lang === 'es' ? 'Título' : 'Title');
    expect(rows[1]).toContain('Nom');
    expect(rows[2]).toContain('only-slug');
  });

  it('says so when the trash is empty', async () => {
    const root = (await createFixture()).nativeElement as HTMLElement;

    expect(query(root, 'trash-empty')?.textContent?.trim()).toBe(labels().emptyState);
  });

  it('shows an error with a retry when the trash cannot be read', async () => {
    store.load.mockRejectedValueOnce(new Error('offline'));
    const fixture = await createFixture();
    const root = fixture.nativeElement as HTMLElement;
    expect(query(root, 'trash-load-failed')).not.toBeNull();

    query(root, 'trash-retry')!.click();
    await fixture.whenStable();

    expect(query(root, 'trash-load-failed')).toBeNull();
    expect(query(root, 'trash-empty')).not.toBeNull();
  });

  it('restores an item, announces it and moves the focus to the next row', async () => {
    store.stored = [
      makeTrashedItem({ id: 'a' }),
      makeTrashedItem({ id: 'b', translations: { en: { title: 'Item B' } } }),
    ];
    const fixture = await createFixture();
    const root = fixture.nativeElement as HTMLElement;

    restoreButtons(root)[0].click();
    await fixture.whenStable();

    expect(store.restore).toHaveBeenCalledWith('a');
    expect(query(root, 'trash-notice')?.textContent?.trim()).toBe(
      labels().restoredNotice('Item A'),
    );
    expect(document.activeElement).toBe(restoreButtons(root)[0]);
  });

  it('moves the focus to Close after the last item is restored', async () => {
    store.stored = [makeTrashedItem()];
    const fixture = await createFixture();
    const root = fixture.nativeElement as HTMLElement;

    restoreButtons(root)[0].click();
    await fixture.whenStable();

    expect(document.activeElement).toBe(query(root, 'trash-close'));
  });

  it.each([
    [409, () => labels().slugTakenError('item-a')],
    [404, () => labels().notInTrashError],
    [500, () => labels().restoreFailedError],
  ])('explains a restore that fails with %i', async (status, message) => {
    store.stored = [makeTrashedItem()];
    store.restore.mockRejectedValueOnce(new HttpErrorResponse({ status }));
    const fixture = await createFixture();
    const root = fixture.nativeElement as HTMLElement;

    restoreButtons(root)[0].click();
    await fixture.whenStable();

    expect(query(root, 'trash-error')?.textContent?.trim()).toBe(message());
    expect(restoreButtons(root)).toHaveLength(1);
  });

  it('sends one restore when the button is pressed twice', async () => {
    store.stored = [makeTrashedItem()];
    const fixture = await createFixture();
    store.pendingIds.set(new Set(['a']));
    await fixture.whenStable();

    restoreButtons(fixture.nativeElement)[0].click();

    expect(store.restore).not.toHaveBeenCalled();
  });

  it('shows the error in a snackbar when the dialog is already closed', async () => {
    store.stored = [makeTrashedItem()];
    let fail!: (error: unknown) => void;
    store.restore.mockReturnValueOnce(new Promise((_, reject) => (fail = reject)));
    const fixture = await createFixture();
    const message = labels().restoreFailedError;

    restoreButtons(fixture.nativeElement)[0].click();
    fixture.destroy();
    fail(new HttpErrorResponse({ status: 500 }));

    await vi.waitFor(() => expect(snackBarOpen).toHaveBeenCalledWith(message, expect.any(String)));
  });
});

import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar } from '@angular/material/snack-bar';
import { LanguageService } from '../../../core/i18n/language.service';
import { confirmDeleteForever, deleteForeverErrorText } from '../../utils/delete-forever';
import { itemTitle } from '../../utils/item-title';
import { TrashStore, TrashedItem } from '../../utils/trash-bin';

export interface TrashDialogData {
  store: TrashStore;
}

export function openTrashDialog(dialog: MatDialog, store: TrashStore): MatDialogRef<TrashDialog> {
  return dialog.open<TrashDialog, TrashDialogData>(TrashDialog, {
    data: { store },
    width: '640px',
    maxWidth: '95vw',
    autoFocus: 'first-heading',
  });
}

@Component({
  selector: 'app-trash-dialog',
  imports: [MatButtonModule, MatDialogModule, MatProgressSpinnerModule],
  templateUrl: './trash-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrashDialog {
  protected readonly language = inject(LanguageService);
  protected readonly store = inject<TrashDialogData>(MAT_DIALOG_DATA).store;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);

  protected readonly loadState = signal<'loading' | 'ready' | 'failed'>('loading');
  /** Read out by screen readers after each restore or deletion. */
  protected readonly notice = signal('');
  protected readonly error = signal('');

  private readonly dateFormat = computed(
    () => new Intl.DateTimeFormat(this.language.language(), { dateStyle: 'medium' }),
  );

  constructor() {
    void this.load();
  }

  protected async load(): Promise<void> {
    this.loadState.set('loading');
    try {
      await this.store.load();
      this.loadState.set('ready');
    } catch {
      this.loadState.set('failed');
    }
  }

  protected retry(): void {
    // The pressed button goes away while the list loads.
    this.focusClose();
    void this.load();
  }

  protected titleOf(item: TrashedItem): string {
    return itemTitle(item, this.language.language());
  }

  protected removedOn(item: TrashedItem): string {
    return this.language.t().trash.removedOn(this.dateFormat().format(new Date(item.trashedAt)));
  }

  protected async restore(item: TrashedItem): Promise<void> {
    // `disabledInteractive` keeps the focus on the button, but a native button still gets clicks.
    if (this.store.isPending(item.id)) {
      return;
    }
    const labels = this.language.t().trash;
    const index = this.store.items().indexOf(item);
    this.notice.set('');
    this.error.set('');
    try {
      await this.store.restore(item.id);
      this.notice.set(labels.restoredNotice(this.titleOf(item)));
      this.focusRow(index);
    } catch (error) {
      this.showError(this.errorText(error, item), labels.closeButton);
    }
  }

  protected async deleteForever(item: TrashedItem): Promise<void> {
    if (this.store.isPending(item.id)) {
      return;
    }
    const labels = this.language.t().trash;
    const title = this.titleOf(item);
    this.notice.set('');
    this.error.set('');
    if (!(await confirmDeleteForever(this.dialog, labels, title))) {
      return;
    }
    const index = this.store.items().findIndex(({ id }) => id === item.id);
    try {
      const { keptPhotos } = await this.store.deleteForever(item.id);
      this.notice.set(labels.deletedForeverNotice(title, keptPhotos));
      this.focusRow(index);
    } catch (error) {
      this.showError(deleteForeverErrorText(error, labels), labels.closeButton);
      // The list was read again, so the row can be gone.
      if (!this.store.items().some(({ id }) => id === item.id)) {
        this.focusRow(index);
      }
    }
  }

  private errorText(error: unknown, item: TrashedItem): string {
    const labels = this.language.t().trash;
    switch (error instanceof HttpErrorResponse ? error.status : undefined) {
      case 409:
        return labels.slugTakenError(item.slug);
      case 404:
        return labels.notInTrashError;
      case 423:
        return labels.deletionStartedError;
      default:
        return labels.restoreFailedError;
    }
  }

  private showError(message: string, dismissLabel: string): void {
    this.error.set(message);
    // The user can close the dialog before the answer arrives.
    if (this.destroyRef.destroyed) {
      this.snackBar.open(message, dismissLabel);
    }
  }

  private focusClose(): void {
    this.host.nativeElement.querySelector<HTMLElement>('[data-testid="trash-close"]')?.focus();
  }

  /** The pressed button is gone with its row, so the focus moves to the row that took its place. */
  private focusRow(index: number): void {
    // The user can close the dialog before the answer arrives.
    if (this.destroyRef.destroyed) {
      return;
    }
    afterNextRender(
      () => {
        const rows = this.host.nativeElement.querySelectorAll('[data-testid="trash-item"]');
        const row = rows[Math.min(index, rows.length - 1)];
        const next = row?.querySelector<HTMLElement>('button');
        if (next) {
          next.focus();
        } else {
          this.focusClose();
        }
      },
      { injector: this.injector },
    );
  }
}

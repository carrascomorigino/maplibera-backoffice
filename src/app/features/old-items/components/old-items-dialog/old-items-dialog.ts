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
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { LanguageService } from '../../../../core/i18n/language.service';
import { openTrashDialog } from '../../../../shared/components/trash-dialog/trash-dialog';
import {
  confirmDeleteForever,
  deleteForeverErrorText,
} from '../../../../shared/utils/delete-forever';
import { hiddenSince } from '../../../../shared/utils/hidden-since';
import { itemTitle } from '../../../../shared/utils/item-title';
import { NothingDeletedError, OldItem, OldItemsService } from '../../services/old-items.service';

@Component({
  selector: 'app-old-items-dialog',
  imports: [MatButtonModule, MatDialogModule, RouterLink],
  templateUrl: './old-items-dialog.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OldItemsDialog {
  protected readonly language = inject(LanguageService);
  protected readonly oldItems = inject(OldItemsService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  /** Read out by screen readers after each deletion. */
  protected readonly notice = signal('');
  protected readonly error = signal('');

  private readonly dateFormat = computed(
    () => new Intl.DateTimeFormat(this.language.language(), { dateStyle: 'medium' }),
  );

  protected titleOf({ item }: OldItem): string {
    return itemTitle(item, this.language.language());
  }

  protected detailsOf({ item, inTrash, source }: OldItem): string {
    const { oldItems, dashboard, statusLabels } = this.language.t();
    const since = hiddenSince(item);
    return [
      source.label(dashboard),
      statusLabels[item.status],
      ...(inTrash ? [oldItems.inTrashLabel] : []),
      since ? oldItems.hiddenSince(this.dateFormat().format(since)) : oldItems.noDateLabel,
    ].join(' · ');
  }

  protected isUnfinished({ item }: OldItem): boolean {
    return 'deletionStartedAt' in item && !!item.deletionStartedAt;
  }

  protected openTrash(entry: OldItem): void {
    const index = this.oldItems.items().indexOf(entry);
    openTrashDialog(this.dialog, entry.source.service.trash)
      .afterClosed()
      .subscribe(() => {
        // Restored or deleted there: its row and the pressed button are gone.
        if (!this.oldItems.items().some(({ item }) => item.id === entry.item.id)) {
          this.focusRow(index);
        }
      });
  }

  protected async deleteForever(entry: OldItem): Promise<void> {
    // `disabledInteractive` keeps the focus on the button, but a native button still gets clicks.
    if (this.oldItems.isPending(entry)) {
      return;
    }
    const labels = this.language.t().trash;
    const title = this.titleOf(entry);
    this.notice.set('');
    this.error.set('');
    if (!(await confirmDeleteForever(this.dialog, labels, title))) {
      return;
    }
    const index = this.oldItems.items().findIndex(({ item }) => item.id === entry.item.id);
    try {
      const { keptPhotos } = await this.oldItems.deleteForever(entry);
      this.notice.set(labels.deletedForeverNotice(title, keptPhotos));
    } catch (error) {
      this.showError(
        error instanceof NothingDeletedError
          ? this.language.t().oldItems.nothingDeletedError
          : deleteForeverErrorText(error, labels),
        labels.closeButton,
      );
    }
    this.focusRow(index);
  }

  private showError(message: string, dismissLabel: string): void {
    this.error.set(message);
    // The user can close the dialog before the answer arrives.
    if (this.destroyRef.destroyed) {
      this.snackBar.open(message, dismissLabel);
    }
  }

  /** The pressed button can be gone with its row. Never on the next "Delete forever". */
  private focusRow(index: number): void {
    if (this.destroyRef.destroyed) {
      return;
    }
    afterNextRender(
      () => {
        const root = this.host.nativeElement;
        const rows = root.querySelectorAll('[data-testid="old-item"]');
        const row = rows[Math.min(index, rows.length - 1)];
        const target =
          row?.querySelector<HTMLElement>('a, button') ??
          root.querySelector<HTMLElement>('[data-testid="old-items-close"]');
        target?.focus();
      },
      { injector: this.injector },
    );
  }
}

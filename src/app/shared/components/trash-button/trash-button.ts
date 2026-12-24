import { ChangeDetectionStrategy, Component, inject, input, viewChild } from '@angular/core';
import { MatButton, MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { LanguageService } from '../../../core/i18n/language.service';
import { TrashStore } from '../../utils/trash-bin';
import { TrashDialog, TrashDialogData } from '../trash-dialog/trash-dialog';

/** Opens the trash of one content type. */
@Component({
  selector: 'app-trash-button',
  imports: [MatButtonModule, MatIconModule],
  template: `
    <button mat-stroked-button type="button" data-testid="trash-button" (click)="open()">
      <mat-icon aria-hidden="true">delete</mat-icon>
      {{ language.t().trash.openButton }}
    </button>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrashButton {
  private readonly dialog = inject(MatDialog);
  protected readonly language = inject(LanguageService);

  private readonly button = viewChild.required(MatButton);

  readonly store = input.required<TrashStore>();

  focus(): void {
    this.button().focus();
  }

  protected open(): void {
    this.dialog.open<TrashDialog, TrashDialogData>(TrashDialog, {
      data: { store: this.store() },
      width: '560px',
      maxWidth: '95vw',
      autoFocus: 'first-heading',
    });
  }
}

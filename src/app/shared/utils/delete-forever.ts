import { HttpErrorResponse } from '@angular/common/http';
import { MatDialog } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { Translations } from '../../core/i18n/models/language.model';
import { ConfirmDialog, ConfirmDialogData } from '../components/confirm-dialog/confirm-dialog';

type TrashLabels = Translations['trash'];

/** The step before every "delete forever". Closing the dialog in any other way is a no. */
export async function confirmDeleteForever(
  dialog: MatDialog,
  labels: TrashLabels,
  itemTitle: string,
): Promise<boolean> {
  const dialogRef = dialog.open<ConfirmDialog, ConfirmDialogData, boolean>(ConfirmDialog, {
    data: {
      title: labels.deleteForeverConfirmTitle,
      message: labels.deleteForeverConfirmMessage(itemTitle),
      confirmLabel: labels.deleteForeverButton,
      cancelLabel: labels.deleteForeverCancelButton,
    },
    // The focus starts on Cancel, so screen readers must read the warning with the title.
    role: 'alertdialog',
    ariaDescribedBy: 'confirm-dialog-message',
    width: '480px',
    maxWidth: '95vw',
  });
  return (await firstValueFrom(dialogRef.afterClosed())) === true;
}

export function deleteForeverErrorText(error: unknown, labels: TrashLabels): string {
  return error instanceof HttpErrorResponse && error.status === 404
    ? labels.notInTrashError
    : labels.deleteForeverFailedError;
}

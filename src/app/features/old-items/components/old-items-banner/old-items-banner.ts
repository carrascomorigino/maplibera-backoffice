import { ChangeDetectionStrategy, Component, DOCUMENT, computed, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { LanguageService } from '../../../../core/i18n/language.service';
import { OldItemsService } from '../../services/old-items.service';
import { OldItemsDialog } from '../old-items-dialog/old-items-dialog';

/** Reminds the owner of the 6 months of the privacy policy. It checks once, when it is created. */
@Component({
  selector: 'app-old-items-banner',
  imports: [MatButtonModule],
  templateUrl: './old-items-banner.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OldItemsBanner {
  private readonly dialog = inject(MatDialog);
  private readonly document = inject(DOCUMENT);
  protected readonly oldItems = inject(OldItemsService);
  protected readonly language = inject(LanguageService);

  /** Empty while a check runs, so the same result is read out again after a retry. */
  protected readonly announcement = computed(() => {
    if (this.oldItems.checking()) {
      return '';
    }
    const labels = this.language.t().oldItems;
    const count = this.oldItems.items().length;
    return [
      ...(count > 0 ? [labels.bannerMessage(count)] : []),
      ...(this.oldItems.checkFailed() ? [labels.checkFailedMessage] : []),
    ].join(' ');
  });

  constructor() {
    void this.oldItems.check();
  }

  protected async retry(): Promise<void> {
    await this.oldItems.check();
    this.keepFocus(!this.oldItems.checkFailed());
  }

  protected review(): void {
    this.dialog
      .open(OldItemsDialog, { width: '720px', maxWidth: '95vw', autoFocus: 'first-heading' })
      .afterClosed()
      .subscribe(() => this.keepFocus(this.oldItems.items().length === 0));
  }

  /** The pressed button goes away with its message, so the focus moves to the page content. */
  private keepFocus(buttonIsGone: boolean): void {
    if (buttonIsGone) {
      this.document.querySelector<HTMLElement>('main')?.focus();
    }
  }
}

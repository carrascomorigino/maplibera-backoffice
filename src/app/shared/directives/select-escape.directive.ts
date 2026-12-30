import { Directive, inject } from '@angular/core';
import { MatSelect } from '@angular/material/select';

/**
 * Escape closes an open list and nothing else. Without this, the `mat-drawer` around the form gets
 * the key first: it closes the whole form and the typed text is lost.
 */
@Directive({
  selector: 'mat-select',
  host: { '(keydown.escape)': 'onEscape($event)' },
})
export class SelectEscapeDirective {
  private readonly select = inject(MatSelect);

  protected onEscape(event: Event): void {
    if (!this.select.panelOpen) {
      return;
    }
    event.stopPropagation();
    event.preventDefault();
    this.select.close();
  }
}

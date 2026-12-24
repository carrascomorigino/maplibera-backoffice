import { DOCUMENT, Injector, afterNextRender } from '@angular/core';

/**
 * A row that changes its place in the DOM loses the keyboard focus. Call this before the change, and
 * call the function that it returns after the change. If the button is disabled now (the row is first
 * or last), the focus goes to an enabled button next to it.
 */
export function rememberFocus(injector: Injector): () => void {
  const document = injector.get(DOCUMENT);
  const focused = document.activeElement as HTMLElement | null;

  return () => {
    afterNextRender(
      () => {
        const active = document.activeElement;
        const movedOn = active !== null && active !== document.body && active !== focused;
        if (!focused?.isConnected || focused === document.body || movedOn) {
          return;
        }
        const target = focused.matches(':disabled')
          ? focused.parentElement?.querySelector<HTMLElement>('button:not(:disabled)')
          : focused;
        target?.focus();
      },
      { injector },
    );
  };
}

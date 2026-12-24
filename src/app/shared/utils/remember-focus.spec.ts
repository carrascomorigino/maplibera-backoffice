import { Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { rememberFocus } from './remember-focus';

describe('rememberFocus', () => {
  let host: HTMLElement;
  let up: HTMLButtonElement;
  let down: HTMLButtonElement;

  beforeEach(() => {
    host = document.createElement('div');
    host.innerHTML = '<button>up</button><button>down</button>';
    document.body.append(host);
    [up, down] = Array.from(host.querySelectorAll('button'));
  });

  afterEach(() => host.remove());

  async function restoreAfter(change: () => void): Promise<void> {
    const restore = rememberFocus(TestBed.inject(Injector));
    change();
    restore();
    TestBed.tick();
  }

  it('gives the focus back to the same button after its row moved', async () => {
    up.focus();
    await restoreAfter(() => up.blur());

    expect(document.activeElement).toBe(up);
  });

  it('uses the next enabled button when the button is disabled now', async () => {
    up.focus();
    await restoreAfter(() => {
      up.blur();
      up.disabled = true;
    });

    expect(document.activeElement).toBe(down);
  });

  it('does not take the focus from a place that the user went to', async () => {
    const other = document.createElement('input');
    host.append(other);
    up.focus();
    await restoreAfter(() => other.focus());

    expect(document.activeElement).toBe(other);
  });
});

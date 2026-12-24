import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { FakeTrash } from '../../testing/fake-trash';
import { TrashDialog } from '../trash-dialog/trash-dialog';
import { TrashButton } from './trash-button';

describe('TrashButton', () => {
  it('opens the trash dialog with its store', () => {
    const open = vi.fn();
    TestBed.configureTestingModule({ providers: [{ provide: MatDialog, useValue: { open } }] });
    const store = new FakeTrash();
    const fixture = TestBed.createComponent(TrashButton);
    fixture.componentRef.setInput('store', store);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector('button')!.click();

    expect(open).toHaveBeenCalledWith(TrashDialog, expect.objectContaining({ data: { store } }));
  });
});

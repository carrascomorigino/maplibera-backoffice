import { Component, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSelect, MatSelectModule } from '@angular/material/select';
import { MatDrawer, MatSidenavModule } from '@angular/material/sidenav';
import { SelectEscapeDirective } from './select-escape.directive';

@Component({
  imports: [MatSelectModule, MatSidenavModule, SelectEscapeDirective],
  template: `
    <mat-drawer-container>
      <mat-drawer mode="over" [opened]="true">
        <mat-select><mat-option value="a">A</mat-option></mat-select>
      </mat-drawer>
    </mat-drawer-container>
  `,
})
class HostComponent {
  readonly drawer = viewChild.required(MatDrawer);
  readonly select = viewChild.required(MatSelect);
}

describe('SelectEscapeDirective', () => {
  let fixture: ComponentFixture<HostComponent>;

  function pressEscape(): void {
    const element: HTMLElement = fixture.nativeElement.querySelector('mat-select');
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('closes only the list while the list is open', () => {
    fixture.componentInstance.select().open();
    fixture.detectChanges();

    pressEscape();

    expect(fixture.componentInstance.select().panelOpen).toBe(false);
    expect(fixture.componentInstance.drawer().opened).toBe(true);
  });

  it('lets the drawer close when the list is closed', () => {
    pressEscape();

    expect(fixture.componentInstance.drawer().opened).toBe(false);
  });
});

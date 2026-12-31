import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { GameFieldsForm, GameFieldsValue } from './game-fields-form';

@Component({
  selector: 'app-host',
  imports: [ReactiveFormsModule, GameFieldsForm],
  template: `<app-game-fields-form [formControl]="control" />`,
})
class HostComponent {
  control = new FormControl<GameFieldsValue>(
    { externalUrls: {}, platforms: [] },
    { nonNullable: true },
  );
}

describe('GameFieldsForm', () => {
  function createFixture() {
    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [provideNoopAnimations()],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('needs a link, because a game that people cannot get does not go in', () => {
    const { control } = createFixture().componentInstance;
    expect(control.valid).toBe(false);

    control.setValue({ externalUrls: { es: 'on Steam' }, platforms: [] });
    expect(control.valid).toBe(false);

    control.setValue({ externalUrls: { es: 'https://example.com/game' }, platforms: [] });
    expect(control.valid).toBe(true);
  });

  it('shows one row per platform', () => {
    const fixture = createFixture();

    fixture.componentInstance.control.setValue({
      externalUrls: { es: 'https://example.com/game' },
      platforms: ['Web', 'Android'],
    });
    fixture.detectChanges();

    const values = Array.from(
      fixture.nativeElement.querySelectorAll('app-string-list-editor input'),
    ).map((input) => (input as HTMLInputElement).value);
    expect(values).toEqual(['Web', 'Android']);
  });
});

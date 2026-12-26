import { TestBed } from '@angular/core/testing';
import { MAT_SNACK_BAR_DEFAULT_OPTIONS } from '@angular/material/snack-bar';
import { appConfig } from './app.config';

describe('appConfig', () => {
  it('shows messages at the top, away from the Save and Cancel buttons of the side panel', () => {
    TestBed.configureTestingModule({ providers: appConfig.providers });

    expect(TestBed.inject(MAT_SNACK_BAR_DEFAULT_OPTIONS).verticalPosition).toBe('top');
  });
});

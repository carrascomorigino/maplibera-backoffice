import { TestBed } from '@angular/core/testing';
import { CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';
import { ProfessionalsListPage } from './professionals-list.page';
import { ProfessionalService } from '../../services/professional.service';
import { TranslationSuggestionService } from '../../../../shared/services/translation-suggestion.service';
import { LanguageService } from '../../../../core/i18n/language.service';
import { Professional, ProfessionalSpecialty } from '../../models/professional.model';
import { FakeProfessionalService, makeProfessional } from '../../testing/fake-professional-service';

describe('ProfessionalsListPage', () => {
  let service: FakeProfessionalService;

  beforeEach(() => {
    service = new FakeProfessionalService();
    TestBed.configureTestingModule({
      providers: [
        { provide: ProfessionalService, useValue: service },
        {
          provide: TranslationSuggestionService,
          useValue: { suggest: vi.fn(() => new Promise(() => {})) },
        },
        { provide: MatSnackBar, useValue: { open: vi.fn() } },
      ],
    });
    TestBed.inject(LanguageService);
  });

  function createFixture() {
    const fixture = TestBed.createComponent(ProfessionalsListPage);
    fixture.detectChanges();
    return fixture;
  }

  function professionalFixture(
    specialty: ProfessionalSpecialty,
    slug: string,
    order = 0,
  ): Professional {
    const sharedFields: Record<string, unknown> = {
      nutritionist: { licenseNumber: 'AB1', dietarySpecialties: [] },
      doctor: { medicalLicenseNumber: 'MD1', medicalSpecialty: 'General' },
      dentist: { licenseNumber: 'DDS1', acceptsChildren: false },
      coach: { certifications: [], coachingAreas: [] },
    }[specialty]!;
    return makeProfessional({
      specialty,
      slug,
      order,
      translations: { en: { name: slug, credentialsTitle: '', bio: '' } },
      ...sharedFields,
    } as Partial<Professional>);
  }

  it('keeps the keyboard focus on the item after a move', async () => {
    service.seed(['a', 'b', 'c'].map((slug, i) => professionalFixture('nutritionist', slug, i)));
    const fixture = createFixture();
    document.body.append(fixture.nativeElement);
    const find = (name: string, slug: string) =>
      [
        ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
          `[data-testid="move-${name}-button"]`,
        ),
      ].find((button) => button.getAttribute('aria-label')!.includes(` ${slug} `))!;

    find('up', 'c').focus();
    find('up', 'c').click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(find('up', 'c'));

    // It is the first one now, so "up" is off and the focus goes to the next button that works.
    find('up', 'c').click();
    await fixture.whenStable();
    expect(find('up', 'c').disabled).toBe(true);
    expect(document.activeElement).toBe(find('down', 'c'));
    fixture.nativeElement.remove();
  });

  it('shows an empty-specialty state for each specialty with no professionals', () => {
    const fixture = createFixture();

    expect(fixture.nativeElement.querySelectorAll('[data-testid^="empty-specialty-"]').length).toBe(
      4,
    );
  });

  it('groups professionals into their specialty section', () => {
    service.seed([
      professionalFixture('nutritionist', 'jane-doe'),
      professionalFixture('doctor', 'john-smith'),
    ]);
    const fixture = createFixture();

    expect(
      fixture.nativeElement.querySelector('[data-testid="specialty-section-nutritionist"]')
        ?.textContent,
    ).toContain('jane-doe');
    expect(
      fixture.nativeElement.querySelector('[data-testid="specialty-section-doctor"]')?.textContent,
    ).toContain('john-smith');
  });

  it('filters to a single specialty when a filter option is selected', () => {
    service.seed([
      professionalFixture('nutritionist', 'jane-doe'),
      professionalFixture('doctor', 'john-smith'),
    ]);
    const fixture = createFixture();

    fixture.componentInstance['activeFilter'].set('nutritionist');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('[data-testid="specialty-section-nutritionist"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="specialty-section-doctor"]'),
    ).toBeNull();
  });

  it('opens the drawer with the specialty locked when an "add" button is clicked', () => {
    const fixture = createFixture();

    (
      fixture.nativeElement.querySelector(
        '[data-testid="add-nutritionist-button"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    const drawer = fixture.nativeElement.querySelector('app-professional-form-drawer');
    expect(drawer).not.toBeNull();
    expect(fixture.componentInstance['drawerContext']()).toEqual({
      mode: 'create',
      specialty: 'nutritionist',
    });
  });

  it('reorders professionals within a specialty via drag-and-drop without touching other specialties', async () => {
    const a = professionalFixture('nutritionist', 'a', 0);
    const b = professionalFixture('nutritionist', 'b', 1);
    const c = professionalFixture('nutritionist', 'c', 2);
    const doctor = professionalFixture('doctor', 'a-doctor', 0);
    service.seed([a, b, c, doctor]);
    const fixture = createFixture();

    const event = {
      previousIndex: 0,
      currentIndex: 2,
      container: { data: [a, b, c] as Professional[] },
    } as unknown as CdkDragDrop<Professional[]>;
    fixture.componentInstance.onDrop('nutritionist', event);
    await Promise.resolve();
    await Promise.resolve();

    const bySlug = new Map(service.professionals().map((p) => [p.slug, p.order]));
    expect(bySlug.get('b')).toBe(0);
    expect(bySlug.get('c')).toBe(1);
    expect(bySlug.get('a')).toBe(2);
    expect(bySlug.get(doctor.slug)).toBe(0);
  });

  it.each([
    ['to-top', 'c', ['c', 'a', 'b']],
    ['up', 'c', ['a', 'c', 'b']],
    ['down', 'a', ['b', 'a', 'c']],
  ])('moves an item with the move-%s button, only inside its own group', async (name, slug, order) => {
    const items = ['a', 'b', 'c'].map((s, i) => professionalFixture('nutritionist', s, i));
    service.seed([...items, professionalFixture('doctor', 'other', 0)]);
    const fixture = createFixture();
    const buttons = fixture.nativeElement.querySelectorAll(
      `[data-testid="move-${name}-button"]`,
    ) as NodeListOf<HTMLButtonElement>;
    const button = [...buttons].find((b) => b.getAttribute('aria-label')!.includes(` ${slug} `))!;

    button.click();
    await new Promise((resolve) => setTimeout(resolve));

    const moved = service.professionals().filter((x) => x.slug !== 'other');
    expect(moved.sort((x, y) => x.order - y.order).map((x) => x.slug)).toEqual(order);
    expect(service.professionals().find((x) => x.slug === 'other')!.order).toBe(0);
  });

  it('closes the drawer when the form emits saved', () => {
    const fixture = createFixture();
    (
      fixture.nativeElement.querySelector(
        '[data-testid="add-nutritionist-button"]',
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    fixture.componentInstance['onSaved']();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-professional-form-drawer')).toBeNull();
  });

  describe('bulk selection', () => {
    async function removeSelected(confirmed: boolean) {
      const professional = professionalFixture('nutritionist', 'a');
      service.seed([professional]);
      const fixture = createFixture();
      vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({
        afterClosed: () => of(confirmed),
      } as ReturnType<MatDialog['open']>);
      const root = fixture.nativeElement as HTMLElement;

      root.querySelector<HTMLInputElement>('[data-testid="select-checkbox"] input')!.click();
      fixture.detectChanges();
      root.querySelector<HTMLButtonElement>('[data-testid="bulk-delete-button"]')!.click();
      await fixture.whenStable();
      return { professional, root };
    }

    it('moves the selected professional to the trash after confirming', async () => {
      const { professional, root } = await removeSelected(true);

      expect(service.delete).toHaveBeenCalledWith(professional.id);
      expect(root.querySelector('[data-testid="bulk-delete-button"]')).toBeNull();
      expect(root.querySelector('app-professional-card')).toBeNull();
    });

    it('removes nothing when the dialog is cancelled', async () => {
      await removeSelected(false);

      expect(service.delete).not.toHaveBeenCalled();
    });
  });
});

import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CdkDrag, CdkDragDrop, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { MatDrawer, MatDrawerContainer, MatDrawerContent } from '@angular/material/sidenav';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Section, SectionStatus } from '../../models/section.model';
import { ContentLanguage } from '../../models/content-language.model';
import { SectionService } from '../../services/section.service';
import { SectionFormDrawer } from '../../components/section-form-drawer/section-form-drawer';
import {
  EditRequestedEvent,
  ResetSelectionRequest,
  SectionListItem,
  TranslateRequestedEvent,
} from '../../components/section-list-item/section-list-item';
import { LanguageService } from '../../../../core/i18n/language.service';
import { bulkRemove } from '../../../../shared/utils/bulk-remove';
import { TrashButton } from '../../../../shared/components/trash-button/trash-button';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { SelectionToolbar } from '../../../../shared/components/selection-toolbar/selection-toolbar';
import { InfiniteScrollDirective } from '../../../../shared/directives/infinite-scroll.directive';
import { moveDown, moveToTop, moveUp } from '../../../../shared/utils/list-reorder';
import { rememberFocus } from '../../../../shared/utils/remember-focus';

type DrawerContext =
  | { mode: 'create' }
  | {
      mode: 'edit';
      section: Section;
      targetLanguage: ContentLanguage;
      staleSourceLanguage?: ContentLanguage;
    }
  | {
      mode: 'translate';
      section: Section;
      targetLanguage: ContentLanguage;
      sourceLanguage: ContentLanguage;
    };

@Component({
  selector: 'app-sections-list',
  imports: [
    CdkDropList,
    CdkDrag,
    MatButtonModule,
    MatButtonToggleModule,
    MatDrawerContainer,
    MatDrawer,
    MatDrawerContent,
    SectionFormDrawer,
    SectionListItem,
    SelectionToolbar,
    InfiniteScrollDirective,
    TrashButton,
  ],
  templateUrl: './sections-list.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionsListPage {
  private readonly sectionService = inject(SectionService);
  protected readonly trash = this.sectionService.trash;
  private readonly trashButton = viewChild.required(TrashButton);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  protected readonly language = inject(LanguageService);

  protected readonly sections = this.sectionService.sections;
  protected readonly drawerContext = signal<DrawerContext | undefined>(undefined);
  protected readonly isDrawerOpen = computed(() => this.drawerContext() !== undefined);
  protected readonly cancelledSelection = signal<ResetSelectionRequest | undefined>(undefined);

  protected readonly selectedIds = signal<ReadonlySet<string>>(new Set());
  protected readonly selectedCount = computed(() => this.selectedIds().size);

  protected readonly statusFilter = signal<SectionStatus | 'all'>('all');
  protected readonly filteredSections = computed(() => {
    const filter = this.statusFilter();
    const all = this.sectionService.sections();
    return filter === 'all' ? all : all.filter((s) => s.status === filter);
  });
  protected readonly reorderingEnabled = computed(() => this.statusFilter() === 'all');

  private readonly PAGE_SIZE = 24;
  protected readonly visibleCount = signal(this.PAGE_SIZE);
  protected readonly visibleSections = computed(() =>
    this.filteredSections().slice(0, this.visibleCount()),
  );
  protected readonly hasMore = computed(() => this.visibleCount() < this.filteredSections().length);

  constructor() {
    effect(() => {
      this.statusFilter();
      this.visibleCount.set(this.PAGE_SIZE);
    });
  }

  protected readonly drawerSection = computed<Section | undefined>(() => {
    const ctx = this.drawerContext();
    return ctx && ctx.mode !== 'create' ? ctx.section : undefined;
  });

  protected readonly drawerTargetLanguage = computed<ContentLanguage>(() => {
    const ctx = this.drawerContext();
    if (!ctx || ctx.mode === 'create') {
      return this.language.language();
    }
    return ctx.targetLanguage;
  });

  protected readonly drawerSourceLanguage = computed<ContentLanguage | undefined>(() => {
    const ctx = this.drawerContext();
    return ctx?.mode === 'translate' ? ctx.sourceLanguage : undefined;
  });

  protected readonly drawerStaleSourceLanguage = computed<ContentLanguage | undefined>(() => {
    const ctx = this.drawerContext();
    return ctx?.mode === 'edit' ? ctx.staleSourceLanguage : undefined;
  });

  protected openCreate(): void {
    this.drawerContext.set({ mode: 'create' });
  }

  protected openEdit(event: EditRequestedEvent): void {
    this.drawerContext.set({
      mode: 'edit',
      section: event.section,
      targetLanguage: event.targetLanguage,
      staleSourceLanguage: event.staleSourceLanguage,
    });
  }

  protected openTranslate(event: TranslateRequestedEvent): void {
    this.drawerContext.set({
      mode: 'translate',
      section: event.section,
      targetLanguage: event.targetLanguage,
      sourceLanguage: event.sourceLanguage,
    });
  }

  onSaved(): void {
    this.drawerContext.set(undefined);
  }

  onCancelled(): void {
    const ctx = this.drawerContext();
    if (ctx?.mode === 'translate') {
      this.cancelledSelection.set({ slug: ctx.section.slug, language: ctx.sourceLanguage });
    }
    this.drawerContext.set(undefined);
  }

  onDrop(event: CdkDragDrop<Section[]>): void {
    const ids = this.sections().map((section) => section.id);
    moveItemInArray(ids, event.previousIndex, event.currentIndex);
    this.sectionService.reorder(ids).catch(() => this.notifyReorderFailed());
  }

  protected onMoveToTop(id: string): void {
    const ids = moveToTop(
      this.sections().map((section) => section.id),
      id,
    );
    this.saveMove(ids);
  }

  protected onMoveUp(id: string): void {
    const ids = moveUp(
      this.sections().map((section) => section.id),
      id,
    );
    this.saveMove(ids);
  }

  protected onMoveDown(id: string): void {
    const ids = moveDown(
      this.sections().map((section) => section.id),
      id,
    );
    this.saveMove(ids);
  }

  private saveMove(ids: string[]): void {
    const restoreFocus = rememberFocus(this.injector);
    void this.sectionService
      .reorder(ids)
      .catch(() => this.notifyReorderFailed())
      .then(restoreFocus);
  }

  protected onNearEnd(): void {
    if (this.hasMore()) {
      this.visibleCount.update((n) => n + this.PAGE_SIZE);
    }
  }

  private notifyReorderFailed(): void {
    const labels = this.language.t().guide.sectionForm;
    this.snackBar.open(labels.actionFailedNotice, labels.actionFailedDismiss);
  }

  protected isSelected(id: string): boolean {
    return this.selectedIds().has(id);
  }

  protected toggleSelection(id: string): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  protected clearSelection(): void {
    this.selectedIds.set(new Set());
  }

  protected requestBulkDelete(): void {
    const labels = this.language.t().bulkSelection;
    const dialogRef = this.dialog.open(ConfirmDialog, {
      data: {
        title: labels.deleteConfirmTitle,
        message: labels.deleteConfirmMessage(this.selectedCount()),
        confirmLabel: labels.deleteConfirmConfirmButton,
        cancelLabel: labels.deleteConfirmCancelButton,
      },
    });
    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        void this.performBulkDelete();
      }
    });
  }

  private async performBulkDelete(): Promise<void> {
    const labels = this.language.t().bulkSelection;
    const ids = [...this.selectedIds()];
    const failed = await bulkRemove(ids, (id) => this.sectionService.delete(id));
    this.selectedIds.set(new Set(failed));
    if (failed.length > 0) {
      this.snackBar.open(labels.actionFailedNotice, labels.actionFailedDismiss);
      return;
    }
    this.snackBar.open(labels.movedToTrashNotice(ids.length), labels.actionFailedDismiss, {
      duration: 6000,
    });
    // The toolbar that held the focus is gone now.
    this.trashButton().focus();
  }
}

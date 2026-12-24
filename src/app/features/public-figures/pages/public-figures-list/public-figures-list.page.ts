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
import {
  PUBLIC_FIGURE_STATUSES,
  PUBLIC_FIGURE_GROUPS,
  PublicFigure,
  PublicFigureStatus,
  PublicFigureGroup,
} from '../../models/public-figure.model';
import { ContentLanguage } from '../../../guide/models/content-language.model';
import { PublicFigureService } from '../../services/public-figure.service';
import { PublicFigureFormDrawer } from '../../components/public-figure-form-drawer/public-figure-form-drawer';
import {
  PublicFigureEditRequestedEvent,
  PublicFigureListItem,
  PublicFigureTranslateRequestedEvent,
} from '../../components/public-figure-list-item/public-figure-list-item';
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
      publicFigure: PublicFigure;
      targetLanguage: ContentLanguage;
      staleSourceLanguage?: ContentLanguage;
    }
  | {
      mode: 'translate';
      publicFigure: PublicFigure;
      targetLanguage: ContentLanguage;
      sourceLanguage: ContentLanguage;
    };

@Component({
  selector: 'app-public-figures-list',
  imports: [
    CdkDropList,
    CdkDrag,
    MatButtonModule,
    MatButtonToggleModule,
    MatDrawerContainer,
    MatDrawer,
    MatDrawerContent,
    PublicFigureFormDrawer,
    PublicFigureListItem,
    SelectionToolbar,
    InfiniteScrollDirective,
    TrashButton,
  ],
  templateUrl: './public-figures-list.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PublicFiguresListPage {
  private readonly publicFigureService = inject(PublicFigureService);
  protected readonly trash = this.publicFigureService.trash;
  private readonly trashButton = viewChild.required(TrashButton);
  private readonly snackBar = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly injector = inject(Injector);
  protected readonly language = inject(LanguageService);

  private readonly PAGE_SIZE = 24;

  protected readonly groups = PUBLIC_FIGURE_GROUPS;
  protected readonly statuses = PUBLIC_FIGURE_STATUSES;
  protected readonly activeFilter = signal<PublicFigureGroup | 'all'>('all');
  protected readonly statusFilter = signal<PublicFigureStatus | 'all'>('all');

  protected readonly filteredPublicFigures = computed<PublicFigure[]>(() => {
    const groupFilter = this.activeFilter();
    const status = this.statusFilter();
    let figures = this.publicFigureService.publicFigures();
    if (groupFilter !== 'all') {
      figures = figures.filter((figure) => figure.group === groupFilter);
    }
    if (status !== 'all') {
      figures = figures.filter((figure) => figure.status === status);
    }
    return figures;
  });

  protected readonly visibleCount = signal(this.PAGE_SIZE);

  protected readonly visiblePublicFigures = computed<PublicFigure[]>(() =>
    this.filteredPublicFigures().slice(0, this.visibleCount()),
  );

  protected readonly hasMore = computed(
    () => this.visibleCount() < this.filteredPublicFigures().length,
  );

  protected readonly reorderingEnabled = computed(
    () => this.activeFilter() === 'all' && this.statusFilter() === 'all',
  );

  constructor() {
    effect(() => {
      this.activeFilter();
      this.statusFilter();
      this.visibleCount.set(this.PAGE_SIZE);
    });
  }

  protected readonly selectedIds = signal<ReadonlySet<string>>(new Set());
  protected readonly selectedCount = computed(() => this.selectedIds().size);

  protected readonly drawerContext = signal<DrawerContext | undefined>(undefined);
  protected readonly isDrawerOpen = computed(() => this.drawerContext() !== undefined);

  protected readonly drawerPublicFigure = computed<PublicFigure | undefined>(() => {
    const ctx = this.drawerContext();
    return ctx && ctx.mode !== 'create' ? ctx.publicFigure : undefined;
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

  protected openEdit(event: PublicFigureEditRequestedEvent): void {
    this.drawerContext.set({
      mode: 'edit',
      publicFigure: event.publicFigure,
      targetLanguage: event.targetLanguage,
      staleSourceLanguage: event.staleSourceLanguage,
    });
  }

  protected openTranslate(event: PublicFigureTranslateRequestedEvent): void {
    this.drawerContext.set({
      mode: 'translate',
      publicFigure: event.publicFigure,
      targetLanguage: event.targetLanguage,
      sourceLanguage: event.sourceLanguage,
    });
  }

  protected onSaved(): void {
    this.drawerContext.set(undefined);
  }

  protected onCancelled(): void {
    this.drawerContext.set(undefined);
  }

  onDrop(event: CdkDragDrop<PublicFigure[]>): void {
    const ids = this.publicFigureService.publicFigures().map((figure) => figure.id);
    moveItemInArray(ids, event.previousIndex, event.currentIndex);
    this.publicFigureService.reorder(ids).catch(() => this.notifyActionFailed());
  }

  protected onMoveToTop(id: string): void {
    const ids = moveToTop(
      this.publicFigureService.publicFigures().map((figure) => figure.id),
      id,
    );
    this.saveMove(ids);
  }

  protected onMoveUp(id: string): void {
    const ids = moveUp(
      this.publicFigureService.publicFigures().map((figure) => figure.id),
      id,
    );
    this.saveMove(ids);
  }

  protected onMoveDown(id: string): void {
    const ids = moveDown(
      this.publicFigureService.publicFigures().map((figure) => figure.id),
      id,
    );
    this.saveMove(ids);
  }

  private saveMove(ids: string[]): void {
    const restoreFocus = rememberFocus(this.injector);
    void this.publicFigureService
      .reorder(ids)
      .catch(() => this.notifyActionFailed())
      .then(restoreFocus);
  }

  protected onNearEnd(): void {
    if (this.hasMore()) {
      this.visibleCount.update((n) => n + this.PAGE_SIZE);
    }
  }

  private notifyActionFailed(): void {
    const form = this.language.t().publicFigures.publicFigureForm;
    this.snackBar.open(form.actionFailedNotice, form.actionFailedDismiss);
  }

  protected statusFilterLabel(status: PublicFigureStatus): string {
    const labels = this.language.t().publicFigures.publicFiguresList;
    switch (status) {
      case 'draft':
        return labels.statusFilterDraftLabel;
      case 'published':
        return labels.statusFilterPublishedLabel;
      case 'paused':
        return labels.statusFilterPausedLabel;
    }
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
    const failed = await bulkRemove(ids, (id) => this.publicFigureService.delete(id));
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

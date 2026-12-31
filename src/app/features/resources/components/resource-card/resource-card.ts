import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Resource, ResourceStatus } from '../../models/resource.model';
import {
  ContentLanguage,
  CONTENT_LANGUAGES,
  CONTENT_LANGUAGE_LABELS,
} from '../../../guide/models/content-language.model';
import { ResourceService } from '../../services/resource.service';
import { BusyOverlay } from '../../../../shared/components/busy-overlay/busy-overlay';
import { LanguageService } from '../../../../core/i18n/language.service';
import { LanguageTags } from '../../../../shared/components/language-tags/language-tags';
import { shownLanguages } from '../../utils/shown-languages';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';

export interface ResourceEditRequestedEvent {
  resource: Resource;
  targetLanguage: ContentLanguage;
  staleSourceLanguage?: ContentLanguage;
}

export interface ResourceTranslateRequestedEvent {
  resource: Resource;
  sourceLanguage: ContentLanguage;
  targetLanguage: ContentLanguage;
}

@Component({
  selector: 'app-resource-card',
  imports: [
    BusyOverlay,
    CdkDragHandle,
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    LanguageTags,
  ],
  templateUrl: './resource-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.inert]': 'busy() ? "" : null',
    '[attr.aria-busy]': 'busy()',
    class:
      'panel-card relative flex min-w-0 flex-col gap-3 p-4 sm:p-5',
  },
})
export class ResourceCard {
  private readonly resourceService = inject(ResourceService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly language = inject(LanguageService);
  protected readonly contentLanguages = CONTENT_LANGUAGES;
  protected readonly contentLanguageLabels = CONTENT_LANGUAGE_LABELS;

  readonly resource = input.required<Resource>();

  /** Locks the card while a save or delete for this item is in flight. */
  protected readonly busy = computed(() => this.resourceService.isPending(this.resource().id));
  readonly selected = input<boolean>(false);
  /** First and last inside its own group, so the moves that do nothing are off. */
  readonly isFirst = input<boolean>(false);
  readonly isLast = input<boolean>(false);

  readonly editRequested = output<ResourceEditRequestedEvent>();
  readonly translateRequested = output<ResourceTranslateRequestedEvent>();
  readonly selectionToggled = output<void>();
  readonly moveToTopRequested = output<void>();
  readonly moveUpRequested = output<void>();
  readonly moveDownRequested = output<void>();

  private readonly _selectedLanguage = signal<ContentLanguage | undefined>(undefined);

  readonly selectedLanguage = computed<ContentLanguage>(
    () => this._selectedLanguage() ?? this.initialLanguageFor(this.resource()),
  );

  readonly translation = computed(
    () =>
      this.resource().translations[this.selectedLanguage()] as
        { title: string; shortDescription: string } | undefined,
  );

  readonly availableLanguages = computed(
    () =>
      this.contentLanguages.filter(
        (lang) => this.resource().translations[lang],
      ) as ContentLanguage[],
  );

  /** Languages that have a text, and that the phone app hides because the item itself is not in them. */
  protected readonly hiddenLanguages = computed(() => {
    const shown = shownLanguages(this.resource());
    return this.availableLanguages()
      .filter((lang) => !shown.includes(lang))
      .map((lang) => this.contentLanguageLabels[lang])
      .join(', ');
  });

  readonly thumbnailUrl = computed<string | undefined>(() => this.resource().images?.[0]?.url);

  protected onLanguageSelected(newLanguage: ContentLanguage): void {
    this._selectedLanguage.set(newLanguage);

    const staleSourceLanguage = this.resource().staleLanguages?.[newLanguage];
    if (staleSourceLanguage) {
      this.editRequested.emit({
        resource: this.resource(),
        targetLanguage: newLanguage,
        staleSourceLanguage,
      });
    }
  }

  protected onTranslateRequested(newLanguage: ContentLanguage): void {
    const previous = this.selectedLanguage();
    this._selectedLanguage.set(newLanguage);
    this.translateRequested.emit({
      resource: this.resource(),
      sourceLanguage: previous,
      targetLanguage: newLanguage,
    });
  }

  protected onLanguageRemoved(lang: ContentLanguage): void {
    const labels = this.language.t().languageTags;
    const dialogRef = this.dialog.open(ConfirmDialog, {
      data: {
        title: labels.removeConfirmTitle,
        message: labels.removeConfirmMessage(this.contentLanguageLabels[lang]),
        confirmLabel: labels.removeConfirmConfirmButton,
        cancelLabel: labels.removeConfirmCancelButton,
      },
    });
    dialogRef.afterClosed().subscribe((confirmed) => {
      if (confirmed) {
        this.resourceService
          .removeTranslation(this.resource().id, lang)
          .catch(() => this.notifyActionFailed());
      }
    });
  }

  protected onEdit(): void {
    const targetLanguage = this.selectedLanguage();
    this.editRequested.emit({
      resource: this.resource(),
      targetLanguage,
      staleSourceLanguage: this.resource().staleLanguages?.[targetLanguage],
    });
  }

  protected statusActionLabel(status: ResourceStatus): string {
    const labels = this.language.t().resources.resourcesList;
    return status === 'published' ? labels.pauseAction : labels.publishAction;
  }

  protected onStatusAction(): void {
    const resource = this.resource();
    const action =
      resource.status === 'published'
        ? this.resourceService.pause(resource.id)
        : this.resourceService.publish(resource.id);
    action.catch(() => this.notifyActionFailed());
  }

  private notifyActionFailed(): void {
    const form = this.language.t().resources.resourceForm;
    this.snackBar.open(form.actionFailedNotice, form.actionFailedDismiss);
  }

  protected statusBadgeClass(status: ResourceStatus): string {
    switch (status) {
      case 'published':
        return 'bg-emerald-50 text-emerald-700';
      case 'paused':
        return 'bg-gold-100 text-gold-800';
      default:
        return 'bg-ink-100 text-ink-600';
    }
  }

  private initialLanguageFor(resource: Resource): ContentLanguage {
    const uiLanguage = this.language.language();
    if (resource.translations[uiLanguage]) {
      return uiLanguage;
    }
    const [first] = this.contentLanguages.filter((lang) => resource.translations[lang]);
    return first ?? uiLanguage;
  }
}

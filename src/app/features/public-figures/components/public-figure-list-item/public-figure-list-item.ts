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
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
  PublicFigure,
  PublicFigureSocialLinks,
  PublicFigureStatus,
} from '../../models/public-figure.model';
import {
  ContentLanguage,
  CONTENT_LANGUAGES,
  CONTENT_LANGUAGE_LABELS,
} from '../../../guide/models/content-language.model';
import { countryDisplayName } from '../../../../shared/models/country.model';
import { PublicFigureService } from '../../services/public-figure.service';
import { BusyOverlay } from '../../../../shared/components/busy-overlay/busy-overlay';
import { LanguageService } from '../../../../core/i18n/language.service';
import { LanguageTags } from '../../../../shared/components/language-tags/language-tags';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';
import { ImageCarousel } from '../../../../shared/components/image-carousel/image-carousel';

export interface PublicFigureEditRequestedEvent {
  publicFigure: PublicFigure;
  targetLanguage: ContentLanguage;
  staleSourceLanguage?: ContentLanguage;
}

export interface PublicFigureTranslateRequestedEvent {
  publicFigure: PublicFigure;
  sourceLanguage: ContentLanguage;
  targetLanguage: ContentLanguage;
}

interface SocialLinkEntry {
  key: keyof PublicFigureSocialLinks;
  url: string;
  ariaLabel: string;
  icon: string;
}

const SOCIAL_LINK_ICONS: readonly { key: keyof PublicFigureSocialLinks; icon: string }[] = [
  { key: 'website', icon: 'language' },
  { key: 'instagram', icon: 'photo_camera' },
  { key: 'youtube', icon: 'smart_display' },
  { key: 'tiktok', icon: 'music_note' },
  { key: 'twitch', icon: 'live_tv' },
];

@Component({
  selector: 'app-public-figure-list-item',
  imports: [
    BusyOverlay,
    CdkDragHandle,
    MatButtonModule,
    MatCheckboxModule,
    MatIconModule,
    LanguageTags,
    ImageCarousel,
  ],
  templateUrl: './public-figure-list-item.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.inert]': 'busy() ? "" : null',
    '[attr.aria-busy]': 'busy()',
    class: 'panel-card relative flex min-w-0 flex-col gap-3 p-4 sm:p-5',
  },
})
export class PublicFigureListItem {
  private readonly publicFigureService = inject(PublicFigureService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly language = inject(LanguageService);
  protected readonly contentLanguages = CONTENT_LANGUAGES;
  protected readonly contentLanguageLabels = CONTENT_LANGUAGE_LABELS;

  readonly publicFigure = input.required<PublicFigure>();

  /** Locks the card while a save or delete for this item is in flight. */
  protected readonly busy = computed(() =>
    this.publicFigureService.isPending(this.publicFigure().id),
  );
  readonly selected = input<boolean>(false);
  readonly isFirst = input<boolean>(false);
  readonly isLast = input<boolean>(false);
  readonly reorderingDisabled = input<boolean>(false);

  readonly editRequested = output<PublicFigureEditRequestedEvent>();
  readonly translateRequested = output<PublicFigureTranslateRequestedEvent>();
  readonly selectionToggled = output<void>();
  readonly moveToTopRequested = output<void>();
  readonly moveUpRequested = output<void>();
  readonly moveDownRequested = output<void>();

  private readonly _selectedLanguage = signal<ContentLanguage | undefined>(undefined);

  readonly selectedLanguage = computed<ContentLanguage>(
    () => this._selectedLanguage() ?? this.initialLanguageFor(this.publicFigure()),
  );

  readonly translation = computed(() => this.publicFigure().translations[this.selectedLanguage()]);

  readonly availableLanguages = computed(
    () =>
      this.contentLanguages.filter(
        (lang) => this.publicFigure().translations[lang],
      ) as ContentLanguage[],
  );

  readonly groupBadgeLabel = computed(
    () => this.language.t().publicFigures.groups[this.publicFigure().group],
  );

  readonly countryLabel = computed<string | undefined>(() => {
    const code = this.publicFigure().countryCode;
    return code ? countryDisplayName(code, this.language.language()) : undefined;
  });

  readonly socialLinkEntries = computed<SocialLinkEntry[]>(() => {
    const links = this.publicFigure().socialLinks;
    const labels = this.language.t().publicFigures.socialNetworks;
    return SOCIAL_LINK_ICONS.flatMap(({ key, icon }) => {
      const url = links[key];
      return url ? [{ key, url, icon, ariaLabel: labels[key] }] : [];
    });
  });

  protected onLanguageSelected(newLanguage: ContentLanguage): void {
    this._selectedLanguage.set(newLanguage);

    const staleSourceLanguage = this.publicFigure().staleLanguages?.[newLanguage];
    if (staleSourceLanguage) {
      this.editRequested.emit({
        publicFigure: this.publicFigure(),
        targetLanguage: newLanguage,
        staleSourceLanguage,
      });
    }
  }

  protected onTranslateRequested(newLanguage: ContentLanguage): void {
    const previous = this.selectedLanguage();
    this._selectedLanguage.set(newLanguage);
    this.translateRequested.emit({
      publicFigure: this.publicFigure(),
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
        this.publicFigureService
          .removeTranslation(this.publicFigure().id, lang)
          .catch(() => this.notifyActionFailed());
      }
    });
  }

  protected onEdit(): void {
    const targetLanguage = this.selectedLanguage();
    this.editRequested.emit({
      publicFigure: this.publicFigure(),
      targetLanguage,
      staleSourceLanguage: this.publicFigure().staleLanguages?.[targetLanguage],
    });
  }

  protected statusActionLabel(status: PublicFigureStatus): string {
    const labels = this.language.t().publicFigures.publicFiguresList;
    return status === 'published' ? labels.pauseAction : labels.publishAction;
  }

  protected onStatusAction(): void {
    const figure = this.publicFigure();
    const action =
      figure.status === 'published'
        ? this.publicFigureService.pause(figure.id)
        : this.publicFigureService.publish(figure.id);
    action.catch(() => this.notifyActionFailed());
  }

  private notifyActionFailed(): void {
    const form = this.language.t().publicFigures.publicFigureForm;
    this.snackBar.open(form.actionFailedNotice, form.actionFailedDismiss);
  }

  protected statusBadgeClass(status: PublicFigureStatus): string {
    switch (status) {
      case 'published':
        return 'bg-emerald-50 text-emerald-700';
      case 'paused':
        return 'bg-gold-100 text-gold-800';
      default:
        return 'bg-ink-100 text-ink-600';
    }
  }

  private initialLanguageFor(publicFigure: PublicFigure): ContentLanguage {
    const uiLanguage = this.language.language();
    if (publicFigure.translations[uiLanguage]) {
      return uiLanguage;
    }
    const [first] = this.contentLanguages.filter((lang) => publicFigure.translations[lang]);
    return first ?? uiLanguage;
  }
}

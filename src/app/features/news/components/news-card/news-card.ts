import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { NewsItem, NewsStatus } from '../../models/news-item.model';
import {
  ContentLanguage,
  CONTENT_LANGUAGES,
  CONTENT_LANGUAGE_LABELS,
} from '../../../guide/models/content-language.model';
import { NewsItemService } from '../../services/news-item.service';
import { BusyOverlay } from '../../../../shared/components/busy-overlay/busy-overlay';
import { LanguageService } from '../../../../core/i18n/language.service';
import { LanguageTags } from '../../../../shared/components/language-tags/language-tags';
import { countryDisplayName } from '../../../../shared/models/country.model';
import { TODAY } from '../../../../shared/utils/today';
import { isPastEvent } from '../../utils/past-event';
import { ConfirmDialog } from '../../../../shared/components/confirm-dialog/confirm-dialog';

export interface NewsEditRequestedEvent {
  item: NewsItem;
  targetLanguage: ContentLanguage;
  staleSourceLanguage?: ContentLanguage;
}

export interface NewsTranslateRequestedEvent {
  item: NewsItem;
  sourceLanguage: ContentLanguage;
  targetLanguage: ContentLanguage;
}

@Component({
  selector: 'app-news-card',
  imports: [BusyOverlay, MatButtonModule, MatCheckboxModule, MatIconModule, LanguageTags],
  templateUrl: './news-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.inert]': 'busy() ? "" : null',
    '[attr.aria-busy]': 'busy()',
    class: 'panel-card relative flex min-w-0 flex-col gap-3 p-4 sm:p-5',
  },
})
export class NewsCard {
  private readonly newsItemService = inject(NewsItemService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);
  private readonly today = inject(TODAY);
  protected readonly language = inject(LanguageService);
  protected readonly contentLanguages = CONTENT_LANGUAGES;
  protected readonly contentLanguageLabels = CONTENT_LANGUAGE_LABELS;

  readonly item = input.required<NewsItem>();

  /** Locks the card while a save or delete for this item is in flight. */
  protected readonly busy = computed(() => this.newsItemService.isPending(this.item().id));
  readonly selected = input<boolean>(false);

  /** Derived, never written back: the environment talks to live data, so opening the list must not
   * change a saved status. */
  protected readonly pastEvent = computed(() => isPastEvent(this.item(), this.today()));
  protected readonly publishBlocked = computed(
    () => this.pastEvent() && this.item().status !== 'published',
  );

  readonly editRequested = output<NewsEditRequestedEvent>();
  readonly translateRequested = output<NewsTranslateRequestedEvent>();
  readonly selectionToggled = output<void>();

  private readonly _selectedLanguage = signal<ContentLanguage | undefined>(undefined);

  readonly selectedLanguage = computed<ContentLanguage>(
    () => this._selectedLanguage() ?? this.initialLanguageFor(this.item()),
  );

  readonly translation = computed(() => this.item().translations[this.selectedLanguage()]);

  readonly availableLanguages = computed(
    () =>
      this.contentLanguages.filter((lang) => this.item().translations[lang]) as ContentLanguage[],
  );

  protected onLanguageSelected(newLanguage: ContentLanguage): void {
    this._selectedLanguage.set(newLanguage);

    const staleSourceLanguage = this.item().staleLanguages?.[newLanguage];
    if (staleSourceLanguage) {
      this.editRequested.emit({
        item: this.item(),
        targetLanguage: newLanguage,
        staleSourceLanguage,
      });
    }
  }

  protected onTranslateRequested(newLanguage: ContentLanguage): void {
    const previous = this.selectedLanguage();
    this._selectedLanguage.set(newLanguage);
    this.translateRequested.emit({
      item: this.item(),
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
        this.newsItemService
          .removeTranslation(this.item().id, lang)
          .catch(() => this.notifyActionFailed());
      }
    });
  }

  protected onEdit(): void {
    const targetLanguage = this.selectedLanguage();
    this.editRequested.emit({
      item: this.item(),
      targetLanguage,
      staleSourceLanguage: this.item().staleLanguages?.[targetLanguage],
    });
  }

  protected statusActionLabel(status: NewsStatus): string {
    const labels = this.language.t().news.newsList;
    return status === 'published' ? labels.pauseAction : labels.publishAction;
  }

  protected onStatusAction(): void {
    const item = this.item();
    // Read the day again: the page may stay open past midnight, and a button that is
    // `disabledInteractive` still receives focus.
    if (item.status !== 'published' && isPastEvent(item, this.today())) {
      return;
    }
    const action =
      item.status === 'published'
        ? this.newsItemService.pause(item.id)
        : this.newsItemService.publish(item.id);
    action.catch(() => this.notifyActionFailed());
  }

  private notifyActionFailed(): void {
    const form = this.language.t().news.newsForm;
    this.snackBar.open(form.actionFailedNotice, form.actionFailedDismiss);
  }

  protected countryAvailabilityIndicator(): string {
    const codes = this.item().availableCountries;
    const labels = this.language.t().news.newsList;
    if (!codes?.length) {
      return labels.countryAvailabilityIndicator(labels.countryAvailabilityWorldwide);
    }
    const uiLanguage = this.language.language();
    const names = codes.map((code) => countryDisplayName(code, uiLanguage)).join(', ');
    return labels.countryAvailabilityIndicator(names);
  }

  protected statusBadgeClass(status: NewsStatus): string {
    switch (status) {
      case 'published':
        return 'bg-emerald-50 text-emerald-700';
      case 'paused':
        return 'bg-gold-100 text-gold-800';
      default:
        return 'bg-ink-100 text-ink-600';
    }
  }

  private initialLanguageFor(item: NewsItem): ContentLanguage {
    const uiLanguage = this.language.language();
    if (item.translations[uiLanguage]) {
      return uiLanguage;
    }
    const [first] = this.contentLanguages.filter((lang) => item.translations[lang]);
    return first ?? uiLanguage;
  }
}

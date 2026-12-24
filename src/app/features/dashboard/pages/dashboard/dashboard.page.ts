import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { SectionService } from '../../../guide/services/section.service';
import { ResourceService } from '../../../resources/services/resource.service';
import { NewsItemService } from '../../../news/services/news-item.service';
import { OrganizationService } from '../../../organizations/services/organization.service';
import { ProfessionalService } from '../../../professionals/services/professional.service';
import { PublicFigureService } from '../../../public-figures/services/public-figure.service';
import { LanguageService } from '../../../../core/i18n/language.service';

type ItemStatus = 'draft' | 'published' | 'paused';

interface DashboardCard {
  key: string;
  label: string;
  icon: string;
  total: number;
  published: number;
  draft: number;
  paused: number;
  routerLink: string;
}

@Component({
  selector: 'app-dashboard',
  imports: [MatIconModule, RouterLink],
  templateUrl: './dashboard.page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardPage {
  private readonly sectionService = inject(SectionService);
  private readonly resourceService = inject(ResourceService);
  private readonly newsItemService = inject(NewsItemService);
  private readonly organizationService = inject(OrganizationService);
  private readonly professionalService = inject(ProfessionalService);
  private readonly publicFigureService = inject(PublicFigureService);
  protected readonly language = inject(LanguageService);

  protected readonly cards = computed<DashboardCard[]>(() => {
    const labels = this.language.t().dashboard;
    return [
      this.toCard(
        'sections',
        labels.sectionsLabel,
        'menu_book',
        this.sectionService.sections(),
        '/guide/sections',
      ),
      this.toCard(
        'resources',
        labels.resourcesLabel,
        'collections_bookmark',
        this.resourceService.resources(),
        '/resources',
      ),
      this.toCard('news', labels.newsLabel, 'newspaper', this.newsItemService.items(), '/news'),
      this.toCard(
        'organizations',
        labels.organizationsLabel,
        'groups',
        this.organizationService.organizations(),
        '/organizations',
      ),
      this.toCard(
        'professionals',
        labels.professionalsLabel,
        'medical_services',
        this.professionalService.professionals(),
        '/professionals',
      ),
      this.toCard(
        'public-figures',
        labels.publicFiguresLabel,
        'record_voice_over',
        this.publicFigureService.publicFigures(),
        '/public-figures',
      ),
    ];
  });

  private toCard(
    key: string,
    label: string,
    icon: string,
    items: { status: ItemStatus }[],
    routerLink: string,
  ): DashboardCard {
    return {
      key,
      label,
      icon,
      total: items.length,
      published: items.filter((item) => item.status === 'published').length,
      draft: items.filter((item) => item.status === 'draft').length,
      paused: items.filter((item) => item.status === 'paused').length,
      routerLink,
    };
  }
}

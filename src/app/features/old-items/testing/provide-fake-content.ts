import { TODAY } from '../../../shared/utils/today';
import { FakeSectionService } from '../../guide/testing/fake-section-service';
import { SectionService } from '../../guide/services/section.service';
import { NewsItemService } from '../../news/services/news-item.service';
import { FakeNewsItemService } from '../../news/testing/fake-news-item-service';
import { OrganizationService } from '../../organizations/services/organization.service';
import { FakeOrganizationService } from '../../organizations/testing/fake-organization-service';
import { ProfessionalService } from '../../professionals/services/professional.service';
import { FakeProfessionalService } from '../../professionals/testing/fake-professional-service';
import { PublicFigureService } from '../../public-figures/services/public-figure.service';
import { FakePublicFigureService } from '../../public-figures/testing/fake-public-figure-service';
import { ResourceService } from '../../resources/services/resource.service';
import { FakeResourceService } from '../../resources/testing/fake-resource-service';

/** The six content services as test doubles, on 2026-12-29: old means until 2026-07-29. */
export function makeFakeContent() {
  const fakes = {
    sections: new FakeSectionService(),
    resources: new FakeResourceService(),
    news: new FakeNewsItemService(),
    organizations: new FakeOrganizationService(),
    professionals: new FakeProfessionalService(),
    publicFigures: new FakePublicFigureService(),
  };
  const providers = [
    { provide: SectionService, useValue: fakes.sections },
    { provide: ResourceService, useValue: fakes.resources },
    { provide: NewsItemService, useValue: fakes.news },
    { provide: OrganizationService, useValue: fakes.organizations },
    { provide: ProfessionalService, useValue: fakes.professionals },
    { provide: PublicFigureService, useValue: fakes.publicFigures },
    { provide: TODAY, useValue: () => '2026-12-29' },
  ];
  return { ...fakes, providers };
}

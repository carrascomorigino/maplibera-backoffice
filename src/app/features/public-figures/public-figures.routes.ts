import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/public-figures-list/public-figures-list.page').then(
        (m) => m.PublicFiguresListPage,
      ),
  },
];

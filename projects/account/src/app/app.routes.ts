import { Routes } from '@angular/router';
import { ForbiddenPage, LoginPage, authGuard, authMatchGuard } from 'shared-ui';

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'forbidden', component: ForbiddenPage, canActivate: [authGuard] },
  {
    path: '',
    pathMatch: 'full',
    canMatch: [authMatchGuard],
    canActivate: [authGuard],
    data: { roles: ['admin'] },
    loadComponent: () => import('./app').then((module) => module.App),
  },
  { path: '**', redirectTo: '' },
];

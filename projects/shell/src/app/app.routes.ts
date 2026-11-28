import { loadRemoteModule } from '@angular-architects/module-federation';
import { Routes } from '@angular/router';
import { ForbiddenPage, LoginPage, authGuard, authMatchGuard } from 'shared-ui';

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'forbidden', component: ForbiddenPage, canActivate: [authGuard] },
  { path: '', pathMatch: 'full', redirectTo: 'product' },
  {
    path: 'product',
    canMatch: [authMatchGuard],
    canActivate: [authGuard],
    loadComponent: () =>
      loadRemoteModule({
        type: 'module',
        remoteEntry: 'http://localhost:4201/remoteEntry.js',
        exposedModule: './Component',
      }).then((m) => m.App),
  },
  {
    path: 'account',
    canMatch: [authMatchGuard],
    canActivate: [authGuard],
    data: { roles: ['admin'] },
    loadComponent: () =>
      loadRemoteModule({
        type: 'module',
        remoteEntry: 'http://localhost:4202/remoteEntry.js',
        exposedModule: './Component',
      }).then((m) => m.App),
  },
  { path: '**', redirectTo: 'product' },
];

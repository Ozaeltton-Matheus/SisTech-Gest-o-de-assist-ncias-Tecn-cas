
import { provideHttpClient } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, Routes, withInMemoryScrolling } from '@angular/router';
import { LoginPage } from './login';
import { RegistrationPage } from './register';
import { TechnicianPage } from './technician';
import { WorkspacePage } from './workspace';
import { roleGuard } from './role.guard';
import { AccessDeniedPage } from './access-denied';

const workspaceRoutes: Routes = [
  'dashboard',
  'clients',
  'devices',
  'technicians',
  'services',
  'orders',
  'appointments',
  'budgets',
  'payments',
  'order-detail',
  'portal',
  'portal-request',
  'portal-budget',
].map((path) => {
  const clientPaths = ['portal', 'portal-request', 'portal-budget'];
  const roles = clientPaths.includes(path) ? ['CLIENTE'] : ['ADMIN', 'FUNCIONARIO'];
  return {
    path,
    component: WorkspacePage,
    canActivate: [roleGuard],
    data: { roles },
  };
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(),
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      [
        { path: '', pathMatch: 'full', redirectTo: 'login' },
        { path: 'login', component: LoginPage },
        { path: 'register', component: RegistrationPage },
        { path: 'technician', component: TechnicianPage, canActivate: [roleGuard], data: { roles: ['FUNCIONARIO'] } },
        { path: 'acesso-negado', component: AccessDeniedPage },
        ...workspaceRoutes,
        { path: '**', redirectTo: 'login' },
      ],
      withInMemoryScrolling({ anchorScrolling: 'enabled' }),
    ),
  ],
};

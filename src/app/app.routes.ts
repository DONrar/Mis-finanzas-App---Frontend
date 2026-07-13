import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin.guard';
import { portalGuard } from './core/guards/portal.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./layout/tabs.page').then((m) => m.TabsPage),
    canActivate: [adminGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.page').then((m) => m.DashboardPage),
      },
      {
        path: 'clientes',
        loadComponent: () =>
          import('./pages/clientes/clientes.page').then((m) => m.ClientesPage),
      },
      {
        path: 'prestamos',
        loadComponent: () =>
          import('./pages/prestamos/prestamos.page').then((m) => m.PrestamosPage),
      },
      {
        path: 'prestamos/nuevo',
        loadComponent: () =>
          import('./pages/prestamos/prestamo-nuevo.page').then((m) => m.PrestamoNuevoPage),
      },
      {
        path: 'prestamos/:id',
        loadComponent: () =>
          import('./pages/prestamos/prestamo-detalle.page').then((m) => m.PrestamoDetallePage),
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/portal/login.page').then((m) => m.PortalLoginPage),
  },
  {
    path: 'portal/dashboard',
    canActivate: [portalGuard],
    loadComponent: () => import('./pages/portal/dashboard.page').then((m) => m.PortalDashboardPage),
  },
  {
    path: 'admin/login',
    loadComponent: () => import('./pages/admin-login/admin-login.page').then((m) => m.AdminLoginPage),
  },
  { path: '**', redirectTo: 'dashboard' },
];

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
        path: 'finanzas',
        loadComponent: () =>
          import('./pages/finanzas/finanzas.page').then((m) => m.FinanzasPage),
      },
      {
        path: 'compras',
        loadComponent: () =>
          import('./pages/compras/compras.page').then((m) => m.ComprasPage),
      },
      {
        path: 'compras/proximas',
        loadComponent: () =>
          import('./pages/compras/cuotas-del-mes.page').then((m) => m.CuotasDelMesPage),
      },
      {
        path: 'tarjetas/:id',
        loadComponent: () =>
          import('./pages/tarjetas/tarjeta-detalle.page').then((m) => m.TarjetaDetallePage),
      },
      {
        path: 'deudas',
        loadComponent: () =>
          import('./pages/deudas/deudas.page').then((m) => m.DeudasPage),
      },
      {
        path: 'negocio',
        loadComponent: () =>
          import('./pages/negocio/negocio.page').then((m) => m.NegocioPage),
      },
      {
        path: 'negocio/:id',
        loadComponent: () =>
          import('./pages/negocio/producto-detalle.page').then((m) => m.ProductoDetallePage),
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

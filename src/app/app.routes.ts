/**
 * app.routes.ts
 *
 * Every route, lazily loaded, with its guard. Student pages need the user
 * session (authGuard), and a signed-out visitor lands on /welcome, which checks
 * the server before offering to log in; /welcome, /login and /register are for
 * signed-out users (guestGuard). The admin console needs the admin session (adminGuard), and
 * /admin/login is for signed-out admins (adminGuestGuard). /error shows a
 * failure handed over by the error interceptor; any unknown path renders the
 * same page as "page not found".
 */
import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './Core/Guards/auth.guard';
import { adminGuard, adminGuestGuard } from './Core/Guards/admin.guard';

export const routes: Routes = [
  {
    path: 'welcome',
    canActivate: [guestGuard],
    loadComponent: () => import('./Features/Welcome/welcome.page').then((m) => m.WelcomePage),
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./Features/Auth/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./Features/Auth/register.page').then((m) => m.RegisterPage),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () => import('./Features/Worksheets/worksheets.page').then((m) => m.WorksheetsPage),
  },
  {
    path: 'worksheet/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./Features/Transactions/transactions.page').then((m) => m.TransactionsPage),
  },
  {
    path: 'worksheet/:id/analytics',
    canActivate: [authGuard],
    loadComponent: () => import('./Features/Analytics/analytics.page').then((m) => m.AnalyticsPage),
  },
  {
    path: 'worksheet/:id/charts',
    canActivate: [authGuard],
    loadComponent: () => import('./Features/Charts/charts.page').then((m) => m.ChartsPage),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () => import('./Features/Users/profile.page').then((m) => m.ProfilePage),
  },
  {
    path: 'admin/login',
    canActivate: [adminGuestGuard],
    loadComponent: () => import('./Features/Admin/admin-login.page').then((m) => m.AdminLoginPage),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () => import('./Features/Admin/admin-dashboard.page').then((m) => m.AdminDashboardPage),
  },
  {
    path: 'admin/manage',
    canActivate: [adminGuard],
    loadComponent: () => import('./Features/Admin/admin-management.page').then((m) => m.AdminManagementPage),
  },
  {
    path: 'admin/users',
    canActivate: [adminGuard],
    loadComponent: () => import('./Features/Admin/admin-users.page').then((m) => m.AdminUsersPage),
  },
  {
    path: 'admin/monitoring',
    canActivate: [adminGuard],
    loadComponent: () => import('./Features/Admin/admin-monitoring.page').then((m) => m.AdminMonitoringPage),
  },
  {
    path: 'error',
    loadComponent: () => import('./Shared/Ui/error-page').then((m) => m.ErrorPage),
  },
  {
    path: '**',
    loadComponent: () => import('./Shared/Ui/error-page').then((m) => m.ErrorPage),
  },
];
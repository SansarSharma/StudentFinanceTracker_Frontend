/**
 * Application config — the single wiring point.
 *
 * HTTP client + both interceptors + the base-URL token (from the active
 * build's environment file), and every gateway
 * port -> adapter binding for all modules (student + admin).
 */
import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { environment } from '../environments/environment';
import { API_BASE_URL } from './Core/Http/api-base-url.token';
import { apiErrorInterceptor } from './Core/Http/api-error.interceptor';
import { authInterceptor } from './Core/Http/auth.interceptor';

import { AuthGateway } from './Client/Auth/auth.gateway';
import { AuthHttp } from './Client/Auth/auth.http';
import { UsersGateway } from './Client/Users/users.gateway';
import { UsersHttp } from './Client/Users/users.http';
import { AccountGateway } from './Client/Account/account.gateway';
import { AccountHttp } from './Client/Account/account.http';
import { WorksheetsGateway } from './Client/Worksheets/worksheets.gateway';
import { WorksheetsHttp } from './Client/Worksheets/worksheets.http';
import { TransactionsGateway } from './Client/Transactions/transactions.gateway';
import { TransactionsHttp } from './Client/Transactions/transactions.http';
import { AnalyticsGateway } from './Client/Analytics/analytics.gateway';
import { AnalyticsHttp } from './Client/Analytics/analytics.http';
import { ChartsGateway } from './Client/Charts/charts.gateway';
import { ChartsHttp } from './Client/Charts/charts.http';
import { CsvGateway } from './Client/Csv/csv.gateway';
import { CsvHttp } from './Client/Csv/csv.http';
import { AdminAuthGateway } from './Client/Admin/admin-auth.gateway';
import { AdminAuthHttp } from './Client/Admin/admin-auth.http';
import { AdminUsersGateway } from './Client/Admin/admin-users.gateway';
import { AdminUsersHttp } from './Client/Admin/admin-users.http';
import { AdminManagementGateway } from './Client/Admin/admin-management.gateway';
import { AdminManagementHttp } from './Client/Admin/admin-management.http';
import { AdminMonitoringGateway } from './Client/Admin/admin-monitoring.gateway';
import { AdminMonitoringHttp } from './Client/Admin/admin-monitoring.http';
import { SystemGateway } from './Client/System/system.gateway';
import { SystemHttp } from './Client/System/system.http';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideHttpClient(withInterceptors([authInterceptor, apiErrorInterceptor])),
    { provide: API_BASE_URL, useValue: environment.apiBaseUrl },

    { provide: AuthGateway, useClass: AuthHttp },
    { provide: UsersGateway, useClass: UsersHttp },
    { provide: AccountGateway, useClass: AccountHttp },
    { provide: WorksheetsGateway, useClass: WorksheetsHttp },
    { provide: TransactionsGateway, useClass: TransactionsHttp },
    { provide: AnalyticsGateway, useClass: AnalyticsHttp },
    { provide: ChartsGateway, useClass: ChartsHttp },
    { provide: CsvGateway, useClass: CsvHttp },
    { provide: AdminAuthGateway, useClass: AdminAuthHttp },
    { provide: AdminUsersGateway, useClass: AdminUsersHttp },
    { provide: AdminManagementGateway, useClass: AdminManagementHttp },
    { provide: AdminMonitoringGateway, useClass: AdminMonitoringHttp },
    { provide: SystemGateway, useClass: SystemHttp },
  ],
};
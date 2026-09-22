/**
 * environments/environment.development.ts
 *
 * Development settings, swapped in for environment.ts by the development
 * configuration (`ng serve`, `ng build --configuration development`). The
 * backend runs locally on port 8080 and allows the dev origin
 * http://localhost:4200 through CORS, so it is called directly with no proxy.
 */
export const environment = {
  apiBaseUrl: 'http://localhost:8080',
};

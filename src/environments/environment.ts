/**
 * environments/environment.ts
 *
 * Production settings, used by `ng build` (the default production
 * configuration). The development build swaps in environment.development.ts.
 *
 * apiBaseUrl is the backend's public origin (scheme + host, no trailing
 * slash). It is baked into the bundle at build time, so changing it means
 * rebuilding. The backend's CORS_ALLOWED_ORIGIN must name this app's production
 * origin, https://studentfinancetracker.onrender.com.
 */
export const environment = {
  apiBaseUrl: 'https://studentfinancetracker-backend.onrender.com',
};

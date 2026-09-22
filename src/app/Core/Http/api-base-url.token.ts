/**
 * API_BASE_URL — injection token for the backend origin.
 *
 * Centralized so the base URL lives in exactly one place. app.config.ts provides
 * it from environment.apiBaseUrl (src/environments), so each build
 * configuration supplies its own value without touching any adapter.
 */
import { InjectionToken } from '@angular/core';

export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');

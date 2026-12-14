
import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import {
  ApplicationConfig,
  LOCALE_ID,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import {
  AiAnalysisGateway,
  AiSummarySimulatorService,
  CaseApiGateway,
  CaseDataGateway,
  CaseSimulationService,
} from './core/services';

import { routes } from './app.routes';



registerLocaleData(localeEs);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withInMemoryScrolling({ scrollPositionRestoration: 'top' })
    ),
    provideHttpClient(),
    { provide: LOCALE_ID, useValue: 'es' },
    { provide: CaseDataGateway, useExisting: CaseApiGateway },
    { provide: AiAnalysisGateway, useExisting: AiSummarySimulatorService },
  ],
};

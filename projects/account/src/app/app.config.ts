import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter, withNavigationErrorHandler } from '@angular/router';
import { provideDemoAuth } from 'shared-ui';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideDemoAuth({
      appName: 'Account',
      homePath: '/',
      links: [{ label: 'Account', path: '/' }],
    }),
    provideRouter(
      routes,
      withNavigationErrorHandler((failure) => inject(ErrorHandler).handleError(failure.error)),
    ),
  ],
};

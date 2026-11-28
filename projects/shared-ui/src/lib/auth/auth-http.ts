import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { ErrorHandler, Injectable, inject, makeEnvironmentProviders, signal } from '@angular/core';
import { catchError, of, throwError } from 'rxjs';
import { AUTH_SETTINGS, AuthService, AuthSettings } from './auth';

@Injectable({ providedIn: 'root' })
export class ErrorNotice {
  readonly message = signal('');

  clear(): void {
    this.message.set('');
  }
}

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly notice = inject(ErrorNotice);

  handleError(error: unknown): void {
    this.notice.message.set('Something went wrong. Please try again.');
    console.error('An unexpected application error occurred.');
  }
}

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/demo/')) {
    return next(request);
  }

  const session = inject(AuthService).getValidSession();
  return next(
    session
      ? request.clone({
          setHeaders: { Authorization: `Bearer ${session.token}` },
        })
      : request,
  );
};

export const httpErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const notice = inject(ErrorNotice);

  return next(request).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401 && request.url.startsWith('/api/demo/')) {
          notice.message.set('Your session has expired. Please sign in again.');
          auth.logout();
        } else if (error.status === 403) {
          notice.message.set('You do not have permission to perform this action.');
        } else if (error.status === 0) {
          notice.message.set('Unable to reach the server. Please check your connection.');
        } else {
          notice.message.set('The request could not be completed. Please try again.');
        }
      } else {
        notice.message.set('An unexpected request error occurred. Please try again.');
      }

      return throwError(() => error);
    }),
  );
};

export const demoApiInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/demo/')) {
    return next(request);
  }

  const session = inject(AuthService).getValidSession();
  const failure = (status: number) =>
    throwError(
      () =>
        new HttpErrorResponse({
          status,
          url: request.url,
          statusText: 'Demo API response',
        }),
    );

  if (!session || request.headers.get('Authorization') !== `Bearer ${session.token}`) {
    return failure(401);
  }

  if (request.method !== 'GET') {
    return failure(405);
  }

  if (request.url === '/api/demo/unauthorized') {
    return failure(401);
  }

  if (request.url === '/api/demo/server-error') {
    return failure(500);
  }

  if (request.url === '/api/demo/admin') {
    return session.role === 'admin'
      ? of(new HttpResponse({ body: { message: 'Admin report available.' } }))
      : failure(403);
  }

  if (request.url === '/api/demo/profile') {
    return of(
      new HttpResponse({ body: { message: `Signed in as ${session.email} (${session.role}).` } }),
    );
  }

  return failure(404);
};

export function provideDemoAuth(settings: AuthSettings) {
  return makeEnvironmentProviders([
    { provide: AUTH_SETTINGS, useValue: settings },
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideHttpClient(
      withInterceptors([authInterceptor, httpErrorInterceptor, demoApiInterceptor]),
    ),
  ]);
}

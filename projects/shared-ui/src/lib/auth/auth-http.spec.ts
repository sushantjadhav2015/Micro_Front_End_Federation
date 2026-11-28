import {
  HttpClient,
  HttpErrorResponse,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ErrorHandler } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from './auth';
import {
  ErrorNotice,
  GlobalErrorHandler,
  authInterceptor,
  demoApiInterceptor,
  httpErrorInterceptor,
} from './auth-http';

describe('Authentication and error interceptors', () => {
  let client: HttpClient;
  let http: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, httpErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: ErrorHandler, useClass: GlobalErrorHandler },
      ],
    });
    client = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it('attaches a bearer token to the demo API', () => {
    auth.signIn('admin@example.com', 'DemoAdmin123!');
    client.get('/api/demo/profile').subscribe();
    const request = http.expectOne('/api/demo/profile');
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${auth.session()?.token}`);
    request.flush({});
  });

  it('never leaks a token to a third-party origin', () => {
    auth.signIn('admin@example.com', 'DemoAdmin123!');
    client.get('https://example.com/api/demo/profile').subscribe();
    const request = http.expectOne('https://example.com/api/demo/profile');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('does not attach a token when signed out', () => {
    client.get('/api/demo/profile').subscribe();
    const request = http.expectOne('/api/demo/profile');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });

  it('logs out on a demo API 401 and preserves the error for the caller', () => {
    auth.signIn('admin@example.com', 'DemoAdmin123!');
    let status = 0;
    client.get('/api/demo/profile').subscribe({
      error: (error: HttpErrorResponse) => {
        status = error.status;
      },
    });
    http.expectOne('/api/demo/profile').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(status).toBe(401);
    expect(auth.session()).toBeNull();
    expect(TestBed.inject(ErrorNotice).message()).toContain('expired');
  });

  it('does not log out for a third-party 401', () => {
    auth.signIn('admin@example.com', 'DemoAdmin123!');
    client.get('https://example.com/data').subscribe({ error: () => undefined });
    http
      .expectOne('https://example.com/data')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.session()).not.toBeNull();
  });

  it('keeps the session on 403 and shows a permission message', () => {
    auth.signIn('member@example.com', 'DemoMember123!');
    client.get('/api/demo/admin').subscribe({ error: () => undefined });
    http.expectOne('/api/demo/admin').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(auth.session()?.role).toBe('member');
    expect(TestBed.inject(ErrorNotice).message()).toContain('permission');
  });

  it('does not expose server error details to the UI', () => {
    client.get('/api/demo/server-error').subscribe({ error: () => undefined });
    http
      .expectOne('/api/demo/server-error')
      .flush('private backend details', { status: 500, statusText: 'Failure' });
    expect(TestBed.inject(ErrorNotice).message()).toBe(
      'The request could not be completed. Please try again.',
    );
  });

  it('handles unexpected global errors without showing their contents', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    TestBed.inject(ErrorHandler).handleError(new Error('private details'));
    expect(TestBed.inject(ErrorNotice).message()).toBe('Something went wrong. Please try again.');
  });
});

describe('Demo API', () => {
  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, demoApiInterceptor])),
      ],
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    sessionStorage.clear();
  });

  it('rejects unauthenticated requests', () => {
    let status = 0;
    TestBed.inject(HttpClient)
      .get('/api/demo/profile')
      .subscribe({
        error: (error: HttpErrorResponse) => {
          status = error.status;
        },
      });
    expect(status).toBe(401);
  });

  it('rejects member access to admin data', () => {
    TestBed.inject(AuthService).signIn('member@example.com', 'DemoMember123!');
    let status = 0;
    TestBed.inject(HttpClient)
      .get('/api/demo/admin')
      .subscribe({
        error: (error: HttpErrorResponse) => {
          status = error.status;
        },
      });
    expect(status).toBe(403);
  });

  it('allows admin access with an intercepted bearer token', () => {
    TestBed.inject(AuthService).signIn('admin@example.com', 'DemoAdmin123!');
    let message = '';
    TestBed.inject(HttpClient)
      .get<{ message: string }>('/api/demo/admin')
      .subscribe((response) => {
        message = response.message;
      });
    expect(message).toBe('Admin report available.');
  });
});

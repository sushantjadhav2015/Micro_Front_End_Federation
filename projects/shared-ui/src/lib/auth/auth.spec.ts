import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { AuthService, authGuard, authMatchGuard } from './auth';

describe('Demo authentication and authorization', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    sessionStorage.clear();
    vi.useRealTimers();
  });

  it('rejects incorrect credentials', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.signIn('admin@example.com', 'wrong')).toBe(false);
    expect(auth.getValidSession()).toBeNull();
  });

  it('signs in and persists a session without persisting the password', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.signIn(' ADMIN@example.com ', 'DemoAdmin123!')).toBe(true);
    expect(auth.session()?.role).toBe('admin');
    expect(sessionStorage.getItem('mfe.demo.session')).not.toContain('DemoAdmin123!');
  });

  it('restores a valid session after reload', () => {
    TestBed.inject(AuthService).signIn('member@example.com', 'DemoMember123!');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    expect(TestBed.inject(AuthService).session()?.role).toBe('member');
  });

  it('rejects malformed stored sessions', () => {
    sessionStorage.setItem('mfe.demo.session', '{broken');
    expect(TestBed.inject(AuthService).session()).toBeNull();
  });

  it('expires the session and returns to login', () => {
    const auth = TestBed.inject(AuthService);
    auth.signIn('admin@example.com', 'DemoAdmin123!');
    vi.advanceTimersByTime(30 * 60 * 1000);
    expect(auth.getValidSession()).toBeNull();
    expect(sessionStorage.getItem('mfe.demo.session')).toBeNull();
    expect(TestBed.inject(Router).navigateByUrl).toHaveBeenCalledWith('/login', {
      replaceUrl: true,
    });
  });

  it('blocks unauthenticated lazy routes before loading them', () => {
    const result = TestBed.runInInjectionContext(() =>
      authMatchGuard({ path: 'product' }, [], {} as never),
    );
    expect(result instanceof UrlTree).toBe(true);
    expect(result.toString()).toContain('/login');
  });

  it('blocks members from the admin-only Account route', () => {
    TestBed.inject(AuthService).signIn('member@example.com', 'DemoMember123!');
    const result = TestBed.runInInjectionContext(() =>
      authGuard(
        { data: { roles: ['admin'] } } as unknown as ActivatedRouteSnapshot,
        { url: '/account' } as RouterStateSnapshot,
      ),
    );
    expect(result.toString()).toBe('/forbidden');
  });

  it('allows admins to activate Account', () => {
    TestBed.inject(AuthService).signIn('admin@example.com', 'DemoAdmin123!');
    const result = TestBed.runInInjectionContext(() =>
      authGuard(
        { data: { roles: ['admin'] } } as unknown as ActivatedRouteSnapshot,
        { url: '/account' } as RouterStateSnapshot,
      ),
    );
    expect(result).toBe(true);
  });

  it('allows only configured local return URLs', () => {
    const auth = TestBed.inject(AuthService);
    expect(auth.safeReturnUrl('/account')).toBe('/account');
    expect(auth.safeReturnUrl('https://example.com')).toBe('/product');
    expect(auth.safeReturnUrl('//example.com')).toBe('/product');
    expect(auth.safeReturnUrl('/login')).toBe('/product');
  });
});

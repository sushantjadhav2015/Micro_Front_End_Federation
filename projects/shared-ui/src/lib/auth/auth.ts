import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, InjectionToken, inject, signal } from '@angular/core';
import { CanActivateFn, CanMatchFn, Router } from '@angular/router';

export type DemoRole = 'member' | 'admin';

export interface AuthSettings {
  appName: string;
  homePath: string;
  links: { label: string; path: string }[];
}

export interface DemoSession {
  email: string;
  role: DemoRole;
  token: string;
  expiresAt: number;
}

export const AUTH_SETTINGS = new InjectionToken<AuthSettings>('Demo auth settings', {
  providedIn: 'root',
  factory: () => ({
    appName: 'Workspace',
    homePath: '/product',
    links: [
      { label: 'Product', path: '/product' },
      { label: 'Account', path: '/account' },
    ],
  }),
});

export const DEMO_USERS = [
  { email: 'admin@example.com', password: 'DemoAdmin123!', role: 'admin' as const },
  { email: 'member@example.com', password: 'DemoMember123!', role: 'member' as const },
];

const SESSION_KEY = 'mfe.demo.session';
const SESSION_DURATION = 30 * 60 * 1000;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly browser = inject(DOCUMENT).defaultView;
  private readonly router = inject(Router);
  private readonly settings = inject(AUTH_SETTINGS);
  private readonly state = signal<DemoSession | null>(null);
  private expiryTimer: number | undefined;
  readonly session = this.state.asReadonly();

  constructor() {
    this.restoreSession();
    inject(DestroyRef).onDestroy(() => this.browser?.clearTimeout(this.expiryTimer));
  }

  signIn(email: string, password: string): boolean {
    const user = DEMO_USERS.find(
      (candidate) =>
        candidate.email === email.trim().toLowerCase() && candidate.password === password,
    );

    if (!user) {
      return false;
    }

    const session: DemoSession = {
      email: user.email,
      role: user.role,
      token: `demo-${globalThis.crypto.randomUUID()}`,
      expiresAt: Date.now() + SESSION_DURATION,
    };
    this.setSession(session);

    try {
      this.browser?.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      return true;
    }

    return true;
  }

  getValidSession(): DemoSession | null {
    const session = this.state();

    if (session && session.expiresAt <= Date.now()) {
      this.clearSession();
      return null;
    }

    return session;
  }

  logout(): void {
    this.clearSession();
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }

  safeReturnUrl(value: string | null): string {
    return this.settings.links.some((link) => link.path === value)
      ? value!
      : this.settings.homePath;
  }

  private setSession(session: DemoSession): void {
    this.browser?.clearTimeout(this.expiryTimer);
    this.state.set(session);
    this.expiryTimer = this.browser?.setTimeout(
      () => this.logout(),
      session.expiresAt - Date.now(),
    );
  }

  private clearSession(): void {
    this.browser?.clearTimeout(this.expiryTimer);
    this.state.set(null);

    try {
      this.browser?.sessionStorage.removeItem(SESSION_KEY);
    } catch {
      return;
    }
  }

  private restoreSession(): void {
    try {
      const stored: unknown = JSON.parse(
        this.browser?.sessionStorage.getItem(SESSION_KEY) ?? 'null',
      );

      if (this.isValidStoredSession(stored)) {
        this.setSession(stored);
        return;
      }
    } catch {
      this.clearSession();
      return;
    }

    this.clearSession();
  }

  private isValidStoredSession(value: unknown): value is DemoSession {
    if (!value || typeof value !== 'object') {
      return false;
    }

    const session = value as Partial<DemoSession>;
    return (
      DEMO_USERS.some((user) => user.email === session.email && user.role === session.role) &&
      typeof session.token === 'string' &&
      session.token.startsWith('demo-') &&
      typeof session.expiresAt === 'number' &&
      session.expiresAt > Date.now() &&
      session.expiresAt <= Date.now() + SESSION_DURATION
    );
  }
}

function authorize(url: string, roles: DemoRole[] = []) {
  const auth = inject(AuthService);
  const router = inject(Router);
  const session = auth.getValidSession();

  if (!session) {
    return router.createUrlTree(['/login'], { queryParams: { returnUrl: url } });
  }

  if (roles.length > 0 && !roles.includes(session.role)) {
    return router.createUrlTree(['/forbidden']);
  }

  return true;
}

export const authGuard: CanActivateFn = (route, state) => authorize(state.url, route.data['roles']);

export const authMatchGuard: CanMatchFn = (route, segments) =>
  authorize('/' + segments.map((segment) => segment.path).join('/'), route.data?.['roles']);

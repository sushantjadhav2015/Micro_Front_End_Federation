import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { AUTH_SETTINGS, AuthService, DEMO_USERS } from './auth';
import { ErrorNotice } from './auth-http';

@Component({
  selector: 'lib-login',
  imports: [ReactiveFormsModule],
  styleUrl: './auth-ui.scss',
  template: `
    <main class="login">
      <p class="eyebrow">{{ settings.appName }}</p>
      <h1>Sign in</h1>
      <form [formGroup]="form" (ngSubmit)="signIn()">
        <label for="email">Email</label>
        <input id="email" type="email" formControlName="email" autocomplete="username" required />
        @if (form.controls.email.touched && form.controls.email.invalid) {
          <p class="field-error">Enter a valid email address.</p>
        }
        <label for="password">Password</label>
        <input
          id="password"
          type="password"
          formControlName="password"
          autocomplete="current-password"
          required
        />
        @if (error()) {
          <p class="field-error" role="alert">{{ error() }}</p>
        }
        <button type="submit">Sign in</button>
      </form>
      <details>
        <summary>Demo accounts</summary>
        @for (user of users; track user.email) {
          <div class="credential">
            <strong>{{ user.role }}</strong>
            <span>{{ user.email }}</span>
            <code>{{ user.password }}</code>
          </div>
        }
      </details>
    </main>
  `,
})
export class LoginPage {
  protected readonly settings = inject(AUTH_SETTINGS);
  protected readonly users = DEMO_USERS;
  protected readonly error = signal('');
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notice = inject(ErrorNotice);

  constructor() {
    if (this.auth.getValidSession()) {
      void this.router.navigateByUrl(this.settings.homePath, { replaceUrl: true });
    }
  }

  protected signIn(): void {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Enter your email and password.');
      return;
    }

    const { email, password } = this.form.getRawValue();

    if (!this.auth.signIn(email, password)) {
      this.error.set('Email or password is incorrect.');
      return;
    }

    this.notice.clear();
    const returnUrl = this.auth.safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl'));
    void this.router.navigateByUrl(returnUrl, { replaceUrl: true });
  }
}

@Component({
  selector: 'lib-forbidden',
  styleUrl: './auth-ui.scss',
  template: `
    <main class="denied">
      <p class="eyebrow">403 / ACCESS DENIED</p>
      <h1>Admin access required</h1>
      <p>Your account does not have permission to open this page.</p>
      <button type="button" (click)="auth.logout()">Sign in with another account</button>
    </main>
  `,
})
export class ForbiddenPage {
  protected readonly auth = inject(AuthService);
}

@Component({
  selector: 'lib-api-checks',
  styleUrl: './auth-ui.scss',
  template: `
    <section class="api-checks" aria-labelledby="api-title">
      <h2 id="api-title">Demo API</h2>
      <div class="request-controls">
        <label for="request-type">Request</label>
        <select id="request-type" #requestType>
          <option value="profile">Profile</option>
          <option value="admin">Admin report</option>
          <option value="unauthorized">Expired session (401)</option>
          <option value="server-error">Server error (500)</option>
          <option value="global-error">Unexpected application error</option>
        </select>
        <button type="button" (click)="runRequest(requestType.value)">Run request</button>
      </div>
      @if (result()) {
        <p role="status">{{ result() }}</p>
      }
    </section>
  `,
})
export class ApiChecks {
  protected readonly result = signal('');
  private readonly http = inject(HttpClient);
  private readonly notice = inject(ErrorNotice);
  private readonly destroyRef = inject(DestroyRef);

  protected runRequest(path: string): void {
    this.result.set('');
    this.notice.clear();

    if (path === 'global-error') {
      throw new Error('Demo unexpected application error');
    }

    this.http
      .get<{ message: string }>(`/api/demo/${path}`)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => this.result.set(response.message),
        error: () => this.result.set('Request failed.'),
      });
  }
}

@Component({
  selector: 'lib-auth-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, ApiChecks],
  styleUrl: './auth-ui.scss',
  template: `
    <header class="topbar">
      <span class="brand">{{ settings.appName }}</span>
      <span class="demo-label">Client-side demo</span>
      @if (auth.session(); as session) {
        <nav aria-label="Applications">
          @for (link of settings.links; track link.path) {
            <a
              [routerLink]="link.path"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              ariaCurrentWhenActive="page"
              >{{ link.label }}</a
            >
          }
        </nav>
        <span class="identity"
          >{{ session.email }} <strong>{{ session.role }}</strong></span
        >
        <button type="button" (click)="auth.logout()">Sign out</button>
      }
    </header>
    @if (notice.message()) {
      <aside class="notice" role="alert">
        <span>{{ notice.message() }}</span>
        <button type="button" (click)="notice.clear()">Dismiss</button>
      </aside>
    }
    <router-outlet />
    @if (auth.session()) {
      <lib-api-checks />
    }
  `,
})
export class AuthLayout {
  protected readonly auth = inject(AuthService);
  protected readonly settings = inject(AUTH_SETTINGS);
  protected readonly notice = inject(ErrorNotice);
}

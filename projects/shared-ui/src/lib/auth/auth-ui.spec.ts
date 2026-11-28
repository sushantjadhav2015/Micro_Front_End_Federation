import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService, authGuard, authMatchGuard } from './auth';
import { ErrorNotice, provideDemoAuth } from './auth-http';
import { AuthLayout, ForbiddenPage, LoginPage } from './auth-ui';

@Component({ template: '<h1>Protected product</h1>' })
class ProtectedProduct {}

@Component({ template: '<h1>Protected account</h1>' })
class ProtectedAccount {}

describe('Protected application flow', () => {
  let fixture: ComponentFixture<AuthLayout>;
  let router: Router;
  const loadProduct = vi.fn(async () => ProtectedProduct);
  const loadAccount = vi.fn(async () => ProtectedAccount);

  beforeEach(async () => {
    sessionStorage.clear();
    loadProduct.mockClear();
    loadAccount.mockClear();
    TestBed.configureTestingModule({
      imports: [AuthLayout],
      providers: [
        provideDemoAuth({
          appName: 'Workspace',
          homePath: '/product',
          links: [
            { label: 'Product', path: '/product' },
            { label: 'Account', path: '/account' },
          ],
        }),
        provideRouter([
          { path: 'login', component: LoginPage },
          { path: 'forbidden', component: ForbiddenPage, canActivate: [authGuard] },
          {
            path: 'product',
            canMatch: [authMatchGuard],
            canActivate: [authGuard],
            loadComponent: loadProduct,
          },
          {
            path: 'account',
            canMatch: [authMatchGuard],
            canActivate: [authGuard],
            data: { roles: ['admin'] },
            loadComponent: loadAccount,
          },
        ]),
      ],
    });
    fixture = TestBed.createComponent(AuthLayout);
    router = TestBed.inject(Router);
    await fixture.whenStable();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    sessionStorage.clear();
  });

  async function submitLogin(email: string, password: string): Promise<void> {
    const emailInput: HTMLInputElement = fixture.nativeElement.querySelector('#email');
    const passwordInput: HTMLInputElement = fixture.nativeElement.querySelector('#password');
    emailInput.value = email;
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = password;
    passwordInput.dispatchEvent(new Event('input'));
    fixture.nativeElement
      .querySelector('form')
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  it('redirects anonymous access without loading or rendering the remote', async () => {
    await router.navigateByUrl('/product');
    await fixture.whenStable();
    expect(router.url).toBe('/login?returnUrl=%2Fproduct');
    expect(loadProduct).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).not.toContain('Protected product');
    expect(fixture.nativeElement.querySelector('form')).not.toBeNull();
  });

  it('shows an error for invalid credentials and stays on login', async () => {
    await router.navigateByUrl('/product');
    await fixture.whenStable();
    await submitLogin('admin@example.com', 'wrong');
    expect(fixture.nativeElement.textContent).toContain('Email or password is incorrect.');
    expect(loadProduct).not.toHaveBeenCalled();
  });

  it('returns an admin to the protected Account URL after sign-in', async () => {
    await router.navigateByUrl('/account');
    await fixture.whenStable();
    await submitLogin('admin@example.com', 'DemoAdmin123!');
    expect(router.url).toBe('/account');
    expect(fixture.nativeElement.textContent).toContain('Protected account');
    expect(fixture.nativeElement.textContent).toContain('admin@example.com');
  });

  it('blocks a member before loading the Account component', async () => {
    await router.navigateByUrl('/account');
    await fixture.whenStable();
    await submitLogin('member@example.com', 'DemoMember123!');
    expect(router.url).toBe('/forbidden');
    expect(loadAccount).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Admin access required');
  });

  it('protects routes again after logout', async () => {
    TestBed.inject(AuthService).signIn('admin@example.com', 'DemoAdmin123!');
    await router.navigateByUrl('/product');
    await fixture.whenStable();
    TestBed.inject(AuthService).logout();
    await fixture.whenStable();
    await router.navigateByUrl('/product');
    await fixture.whenStable();
    expect(router.url).toContain('/login');
    expect(fixture.nativeElement.textContent).not.toContain('Protected product');
  });

  it('renders centralized errors and allows dismissing them', async () => {
    await router.navigateByUrl('/login');
    TestBed.inject(ErrorNotice).message.set('A request failed.');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      'A request failed.',
    );
    fixture.nativeElement.querySelector('aside button').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('aside')).toBeNull();
  });

  it('protects a standalone remote root before loading its content', async () => {
    router.resetConfig([
      { path: 'login', component: LoginPage },
      {
        path: '',
        pathMatch: 'full',
        canMatch: [authMatchGuard],
        canActivate: [authGuard],
        loadComponent: loadProduct,
      },
    ]);
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(router.url).toBe('/login?returnUrl=%2F');
    expect(loadProduct).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).not.toContain('Protected product');
  });

  it('blocks member access to the standalone Account root', async () => {
    router.resetConfig([
      { path: 'forbidden', component: ForbiddenPage, canActivate: [authGuard] },
      {
        path: '',
        pathMatch: 'full',
        canMatch: [authMatchGuard],
        canActivate: [authGuard],
        data: { roles: ['admin'] },
        loadComponent: loadAccount,
      },
    ]);
    TestBed.inject(AuthService).signIn('member@example.com', 'DemoMember123!');
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(router.url).toBe('/forbidden');
    expect(loadAccount).not.toHaveBeenCalled();
  });
});

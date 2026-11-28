# Shared UI Example

`QuantityInput` is a standalone Angular component reused by Product and Account.
Import it from `shared-ui`, not from the library's internal source files.

## Usage

```ts
import { Component, computed, signal } from '@angular/core';
import { QuantityInput } from 'shared-ui';

@Component({
  imports: [QuantityInput],
  template: `
    <lib-quantity-input label="Quantity" [(value)]="quantity" [min]="1" [max]="10" />
    <p>Total: {{ total() }}</p>
    <button type="button" (click)="quantity.set(1)">Reset quantity</button>
  `,
})
export class OrderExample {
  readonly quantity = signal(1);
  readonly total = computed(() => this.quantity() * 79);
}
```

`[(value)]="quantity"` passes the signal's value into the component and updates
the signal when the component emits `valueChange`. The explicit equivalent is
`[value]="quantity()" (valueChange)="quantity.set($event)"`.

The control commits edits on the native `change` event (for typed values, blur
the field). It clamps quantities to `min` and `max`, truncates decimals, and
restores the previous value when the field is empty. Supply integer limits with
`min <= max` and an initial value within those limits.

## Try It

Run these commands from the workspace root:

```bash
npm run run:all
```

This builds the library first, then starts Shell, Product, and Account.
Open `http://localhost:4200/product` or `http://localhost:4200/account`.

- Product: change quantity to 2 and leave the field. The total becomes $158.00.
- Account: change team seats to 5 and leave the field. The monthly total becomes $60.00.
- Reset restores Product to 1 item or Account to 3 seats.
- Try 99 or 0 to see the quantity limits applied.

The apps reuse UI code, not state. Each parent owns its signal and pricing logic.
Values are in memory and reset when the route component is recreated or the page
reloads. No order or subscription is saved to a backend.

## Build And Test

```bash
npx ng build shared-ui
npx ng test shared-ui --watch=false
```

The workspace resolves `shared-ui` from `dist/shared-ui`. Build the library before
building an individual app. While editing the library, run this in another terminal:

```bash
npm run watch:shared-ui
```

## Authentication Demo

The library also exports the shared authentication service, route guards, HTTP
interceptors, global error handler, sign-in page, and authenticated layout.

| Email              | Password       | Access              |
| ------------------ | -------------- | ------------------- |
| admin@example.com  | DemoAdmin123!  | Product and Account |
| member@example.com | DemoMember123! | Product only        |

Start all apps with `npm run run:all` and open `http://localhost:4200`.
Unauthenticated visits go to `/login`. Successful sign-in returns to the requested
local app route. Account requires the `admin` role; members see `/forbidden`.

- Shell guards remote routes with both `canMatch` and `canActivate`, preventing
  unauthorized lazy loading as well as route activation.
- Standalone Product (`http://localhost:4201`) and Account (`http://localhost:4202`)
  bootstrap a layout, not their feature component. Their root routes are guarded.
- Loaded remotes use the shell's singleton `shared-ui` library and auth service.
  Standalone origins use separate sessions, so sign in separately when opening
  ports 4201 and 4202 directly. This is not cross-origin single sign-on.
- Sessions expire after 30 minutes. Sign out and demo API 401 responses clear
  the session and navigate to login. The demo uses tab-scoped `sessionStorage`;
  it does not persist the password.
- `authInterceptor` attaches the demo bearer token only to relative
  `/api/demo/` URLs. Third-party URLs never receive the token.
- `httpErrorInterceptor` handles 401, 403, network failures, and server errors,
  displays a generic notification, and rethrows errors to callers.
- `GlobalErrorHandler` handles unexpected Angular errors. All three applications
  register browser global error listeners and route-navigation error handling.

### Try The Error Handling

After signing in, use the **Demo API** controls:

- **Profile**: succeeds and shows the signed-in user.
- **Admin report**: succeeds for admins, returns 403 for members.
- **Expired session (401)**: signs out and returns to login.
- **Server error (500)**: shows the shared error notice without signing out.
- **Unexpected application error**: throws an error handled by the global handler.

These requests pass through Angular's `HttpClient` interceptor chain but are
answered by `demoApiInterceptor`, so they do not reach a real backend.

### Security Boundary

This is a client-side teaching example, **not production authentication**.
Credentials are intentionally included in the frontend, tokens are synthetic,
and browser storage/roles can be modified by the user. Route guards do not protect
downloadable JavaScript or server data.

For production, remove the demo users and mock interceptor, use a real identity
provider (OIDC/OAuth with Authorization Code + PKCE or a secure BFF session), and
validate authentication and permissions on every backend endpoint. Choose token
storage and CSRF protection appropriate to that design. Never trust client-side
roles as a server authorization decision.

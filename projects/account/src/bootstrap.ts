import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AuthLayout } from 'shared-ui';
import { appConfig } from './app/app.config';

@Component({
  selector: 'app-root',
  imports: [AuthLayout],
  template: '<lib-auth-layout />',
})
class AccountRoot {}

bootstrapApplication(AccountRoot, appConfig).catch((err) => console.error(err));

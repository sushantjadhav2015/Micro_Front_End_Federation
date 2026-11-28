import { CurrencyPipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { QuantityInput } from 'shared-ui';

@Component({
  imports: [CurrencyPipe, QuantityInput, RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly unitPrice = 79;
  protected readonly quantity = signal(1);
  protected readonly total = computed(() => this.quantity() * this.unitPrice);
}

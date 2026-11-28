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
  protected readonly seatPrice = 12;
  protected readonly seats = signal(3);
  protected readonly monthlyTotal = computed(() => this.seats() * this.seatPrice);
}

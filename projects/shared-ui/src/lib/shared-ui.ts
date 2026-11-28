import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'lib-quantity-input',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
    }
    label {
      display: grid;
      gap: 0.5rem;
      font: inherit;
      font-weight: 600;
    }
    input {
      box-sizing: border-box;
      width: 7rem;
      max-width: 100%;
      min-height: 2.75rem;
      padding: 0.5rem 0.75rem;
      border: 1px solid #747b78;
      border-radius: 4px;
      background: #fff;
      color: #202824;
      font: inherit;
      font-variant-numeric: tabular-nums;
    }
    input:focus-visible {
      outline: 3px solid #13765a;
      outline-offset: 3px;
    }
  `,
  template: `
    <label>
      <span>{{ label() }}</span>
      <input
        #quantityInput
        type="number"
        step="1"
        required
        [min]="min()"
        [max]="max()"
        [value]="value()"
        (change)="changeQuantity(quantityInput)"
      />
    </label>
  `,
})
export class QuantityInput {
  readonly label = input('Quantity');
  readonly value = input(1);
  readonly min = input(1);
  readonly max = input(10);
  readonly valueChange = output<number>();

  protected changeQuantity(inputElement: HTMLInputElement): void {
    const enteredValue = inputElement.valueAsNumber;
    const wholeValue = Number.isFinite(enteredValue) ? Math.trunc(enteredValue) : this.value();
    const nextValue = Math.min(this.max(), Math.max(this.min(), wholeValue));
    inputElement.value = String(nextValue);

    if (nextValue !== this.value()) {
      this.valueChange.emit(nextValue);
    }
  }
}

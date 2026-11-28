import { ComponentFixture, TestBed } from '@angular/core/testing';
import { QuantityInput } from './shared-ui';

describe('QuantityInput', () => {
  let fixture: ComponentFixture<QuantityInput>;
  let inputElement: HTMLInputElement;
  let emittedValues: number[];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuantityInput],
    }).compileComponents();

    fixture = TestBed.createComponent(QuantityInput);
    fixture.componentRef.setInput('label', 'Team seats');
    fixture.componentRef.setInput('value', 3);
    emittedValues = [];
    fixture.componentInstance.valueChange.subscribe((value) => emittedValues.push(value));
    await fixture.whenStable();
    inputElement = fixture.nativeElement.querySelector('input');
  });

  it('renders the supplied label and value', () => {
    expect(fixture.nativeElement.textContent).toContain('Team seats');
    expect(inputElement.value).toBe('3');
  });

  it('emits a quantity change', () => {
    inputElement.value = '5';
    inputElement.dispatchEvent(new Event('change'));
    expect(emittedValues).toEqual([5]);
  });

  it.each([
    ['0', 1],
    ['99', 10],
    ['4.7', 4],
  ])('normalizes %s to %s', (enteredValue, expectedValue) => {
    inputElement.value = enteredValue;
    inputElement.dispatchEvent(new Event('change'));
    expect(emittedValues).toEqual([expectedValue]);
    expect(inputElement.valueAsNumber).toBe(expectedValue);
  });

  it('restores an empty input without emitting a change', () => {
    inputElement.value = '';
    inputElement.dispatchEvent(new Event('change'));
    expect(inputElement.value).toBe('3');
    expect(emittedValues).toEqual([]);
  });

  it('uses bounds supplied by the parent', async () => {
    fixture.componentRef.setInput('min', 2);
    fixture.componentRef.setInput('max', 25);
    await fixture.whenStable();
    inputElement.value = '30';
    inputElement.dispatchEvent(new Event('change'));
    expect(emittedValues).toEqual([25]);
  });

  it('reflects a parent reset', async () => {
    fixture.componentRef.setInput('value', 1);
    await fixture.whenStable();
    expect(inputElement.value).toBe('1');
    expect(emittedValues).toEqual([]);
  });
});

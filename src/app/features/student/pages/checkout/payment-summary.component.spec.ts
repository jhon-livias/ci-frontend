import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PaymentSummaryComponent } from './payment-summary.component';

describe('PaymentSummaryComponent', () => {
  it('exige la declaración de mayoría de edad antes de pagar', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PaymentSummaryComponent);
    const paid: number[] = [];
    fixture.componentInstance.pay.subscribe(() => paid.push(1));
    fixture.componentRef.setInput('product', 'Matrícula Inglés Básico · G10');
    fixture.componentRef.setInput('amount', '230.00');
    fixture.detectChanges();
    const button = fixture.nativeElement.querySelector('button.button') as HTMLButtonElement;
    const text = fixture.nativeElement.textContent as string;
    const checkbox = fixture.nativeElement.querySelector('input[type="checkbox"]') as HTMLInputElement;

    expect(text).toContain('IGV 18% incluido');
    expect(text).toContain('Flete');
    expect(text).toContain('PEN 230.00');
    expect(text).toContain('mayor de 18 años');
    expect(checkbox.checked).toBe(false);
    expect(button.hasAttribute('disabled') || button.disabled).toBe(true);

    checkbox.checked = true;
    checkbox.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const enabled = fixture.nativeElement.querySelector('button.button') as HTMLButtonElement;
    enabled.click();

    expect(paid).toEqual([1]);
  });
});

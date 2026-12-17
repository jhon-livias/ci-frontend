import { Component, computed, input, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { UiButtonComponent } from '../../../../shared/ui/button/ui-button.component';
import { quoteSoles } from './quote-soles';

@Component({
  selector: 'app-payment-summary',
  imports: [RouterLink, UiButtonComponent],
  templateUrl: './payment-summary.component.html',
})
export class PaymentSummaryComponent {
  readonly product = input.required<string>();
  readonly amount = input<string | null>(null);
  readonly payLabel = input('Pagar');
  readonly continueRoute = input('/matricula');
  readonly paying = input(false);
  readonly pay = output<void>();
  readonly remove = output<void>();

  protected readonly terms = signal(false);
  protected readonly termsOpen = signal(false);
  protected readonly quote = computed(() => quoteSoles(this.amount()));

  protected onTerms(event: Event): void {
    this.terms.set((event.target as HTMLInputElement).checked);
  }

  protected submit(): void {
    if (!this.terms() || !this.quote() || this.paying()) return;
    this.pay.emit();
  }
}

import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';

import { StudentWorkspaceService, type CheckoutSession, type StudentEnrollment } from '../../data-access/student-workspace.service';
import { NiubizCheckoutComponent } from '../checkout/niubiz-checkout.component';
import { PayerDetailsDialogComponent, payerDetailsMissing } from '../checkout/payer-details-dialog.component';
import { PaymentSummaryComponent } from '../checkout/payment-summary.component';

@Component({
  selector: 'app-student-enrollment-history',
  imports: [DatePipe, NiubizCheckoutComponent, PayerDetailsDialogComponent, PaymentSummaryComponent],
  templateUrl: './student-enrollment-history.component.html',
})
export class StudentEnrollmentHistoryComponent implements OnInit {
  private readonly api = inject(StudentWorkspaceService);
  protected readonly rows = signal<readonly StudentEnrollment[]>([]);
  protected readonly checkout = signal<CheckoutSession | null>(null);
  protected readonly cart = signal<{ product: string; amount: string; paymentId: string } | null>(null);
  protected readonly paying = signal(false);
  protected readonly message = signal('');
  protected readonly payerOpen = signal(false);

  protected clearCart(): void {
    this.cart.set(null);
    this.checkout.set(null);
  }

  protected async choose(row: StudentEnrollment): Promise<void> {
    if (!row.paymentId) return;
    this.checkout.set(null);
    try {
      const data = await this.api.workspace();
      const payment = data.payments.find((item) => item.id === row.paymentId);
      if (!payment || payment.status === 'CONFIRMED') {
        this.cart.set(null);
        this.message.set('Este pago ya fue confirmado.');
        return;
      }
      this.message.set('');
      this.cart.set({ product: payment.detail, amount: payment.amount, paymentId: row.paymentId });
    } catch {
      this.message.set('No se pudo preparar el cobro.');
    }
  }

  protected async pay(): Promise<void> {
    const cart = this.cart();
    if (!cart) return;
    this.paying.set(true);
    try {
      const session = await this.api.checkout(cart.paymentId);
      this.checkout.set(session);
      this.message.set(session ? 'Continúa en la pasarela para completar el pago.' : 'Este pago ya fue confirmado.');
      if (!session) this.cart.set(null);
    } catch (error) {
      const notice = error instanceof HttpErrorResponse && typeof error.error?.message === 'string' ? error.error.message : 'No se pudo abrir la pasarela. Completa tu DNI y dirección en el perfil.';
      this.message.set(notice);
      this.payerOpen.set(payerDetailsMissing(notice));
    } finally {
      this.paying.set(false);
    }
  }

  ngOnInit(): void {
    void this.api.workspace().then((data) => this.rows.set(data.enrollments)).catch(() => this.message.set('No se pudo cargar el historial.'));
  }
}

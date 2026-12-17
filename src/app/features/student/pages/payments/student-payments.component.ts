import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { formatGatewayDate, StudentWorkspaceService, type CheckoutSession, type PaymentReceipt, type StudentPayment } from '../../data-access/student-workspace.service';
import { NiubizCheckoutComponent } from '../checkout/niubiz-checkout.component';
import { PayerDetailsDialogComponent, payerDetailsMissing } from '../checkout/payer-details-dialog.component';
import { PaymentSummaryComponent } from '../checkout/payment-summary.component';

@Component({
  selector: 'app-student-payments',
  imports: [DatePipe, NiubizCheckoutComponent, PayerDetailsDialogComponent, PaymentSummaryComponent],
  templateUrl: './student-payments.component.html',
})
export class StudentPaymentsComponent implements OnInit {
  private readonly api = inject(StudentWorkspaceService);
  private readonly route = inject(ActivatedRoute);
  protected readonly rows = signal<readonly StudentPayment[]>([]);
  protected readonly preview = signal<StudentPayment | null>(null);
  protected readonly checkout = signal<CheckoutSession | null>(null);
  protected readonly cart = signal<StudentPayment | null>(null);
  protected readonly paying = signal(false);
  protected readonly message = signal('');
  protected readonly payerOpen = signal(false);
  protected readonly result = signal<PaymentReceipt | null>(null);
  protected readonly when = formatGatewayDate;

  ngOnInit(): void {
    void this.load();
  }

  protected clearCart(): void {
    this.cart.set(null);
    this.checkout.set(null);
  }

  protected choose(row: StudentPayment): void {
    this.message.set('');
    this.result.set(null);
    this.checkout.set(null);
    this.cart.set(row);
  }

  protected async pay(): Promise<void> {
    const row = this.cart();
    if (!row) return;
    this.message.set('');
    this.paying.set(true);
    try {
      const session = await this.api.checkout(row.id);
      if (!session) {
        this.message.set('Este pago ya fue confirmado.');
        this.cart.set(null);
        await this.load();
        return;
      }
      this.checkout.set(session);
    } catch (error) {
      const notice = error instanceof HttpErrorResponse && typeof error.error?.message === 'string' ? error.error.message : 'No se pudo abrir la pasarela. Completa tu DNI y dirección en el perfil.';
      this.message.set(notice);
      this.payerOpen.set(payerDetailsMissing(notice));
    } finally {
      this.paying.set(false);
    }
  }

  protected open(row: StudentPayment): void {
    if (row.invoicePdfUrl) {
      window.open(row.invoicePdfUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (row.status !== 'CONFIRMED') {
      this.message.set('El comprobante se habilita cuando la pasarela confirme el pago.');
      return;
    }
    this.preview.set(row);
  }

  protected close(): void {
    this.preview.set(null);
  }

  protected print(): void {
    const pdf = this.preview()?.invoicePdfUrl;
    if (pdf) {
      window.open(pdf, '_blank', 'noopener,noreferrer');
      return;
    }
    window.print();
  }

  private async load(): Promise<void> {
    try {
      const data = await this.api.workspace();
      let payments = data.payments;
      const compra = this.route.snapshot.queryParamMap.get('compra');
      const returned = compra ? payments.find((row) => row.purchaseNumber === compra) : undefined;
      if (returned) {
        const synced = await this.api.syncPayment(returned.id);
        const current = synced ?? returned;
        if (synced) payments = payments.map((row) => row.id === synced.id ? synced : row);
        const receipt = current.receipt?.purchaseNumber === compra ? current.receipt : null;
        this.result.set(receipt);
        if (!receipt) this.message.set(current.status === 'CONFIRMED' ? 'El pago fue confirmado.' : 'El pago sigue pendiente de la pasarela.');
      }
      this.rows.set(payments);
    } catch {
      this.message.set('No se pudo cargar el historial de pagos.');
    }
  }
}

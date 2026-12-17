import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';

import { StudentWorkspaceService, type CheckoutSession, type OfferedGroup, type StudentEnrollment, type StudentPayment } from '../../data-access/student-workspace.service';
import { UiButtonComponent } from '../../../../shared/ui/button/ui-button.component';
import { NiubizCheckoutComponent } from '../checkout/niubiz-checkout.component';
import { PayerDetailsDialogComponent, payerDetailsMissing } from '../checkout/payer-details-dialog.component';
import { PaymentSummaryComponent } from '../checkout/payment-summary.component';

const gatewayMessage = (error: unknown): string => {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object' && 'message' in error.error && typeof error.error.message === 'string') {
    const message = error.error.message;
    if (message.length > 0 && message.length < 180 && !message.includes('<')) return message;
  }
  return 'No se pudo abrir la pasarela. Completa tu DNI y dirección en el perfil.';
};

@Component({
  selector: 'app-student-enroll',
  imports: [DatePipe, UiButtonComponent, NiubizCheckoutComponent, PayerDetailsDialogComponent, PaymentSummaryComponent],
  templateUrl: './student-enroll.component.html',
})
export class StudentEnrollComponent implements OnInit {
  private readonly api = inject(StudentWorkspaceService);
  protected readonly languages = signal<readonly string[]>([]);
  protected readonly minStudents = signal(30);
  protected readonly language = signal('');
  protected readonly last = signal<StudentEnrollment | null>(null);
  protected readonly nextLevel = signal<string | null>(null);
  protected readonly blocked = signal(false);
  protected readonly groups = signal<readonly OfferedGroup[]>([]);
  protected readonly selected = signal('');
  protected readonly pendingCart = signal<{ product: string; amount: string; paymentId: string } | null>(null);
  protected readonly loading = signal(false);
  protected readonly chosen = computed(() => this.groups().find((group) => group.id === this.selected()) ?? null);
  protected readonly message = signal('');
  protected readonly tone = signal<'ok' | 'error'>('ok');
  protected readonly checkout = signal<CheckoutSession | null>(null);
  protected readonly payerOpen = signal(false);

  ngOnInit(): void {
    void this.boot();
  }

  protected onSelectLanguage(event: Event): void {
    void this.onLanguage((event.target as HTMLSelectElement).value);
  }

  protected async onLanguage(value: string): Promise<void> {
    this.language.set(value);
    this.selected.set('');
    this.pendingCart.set(null);
    this.checkout.set(null);
    this.message.set('');
    if (!value) {
      this.groups.set([]);
      this.last.set(null);
      return;
    }
    try {
      const result = await this.api.groups(value);
      this.last.set(result.last);
      this.nextLevel.set(result.nextLevel);
      this.blocked.set(result.blocked);
      this.groups.set(result.groups);
      this.minStudents.set(result.minStudents || 30);
      if (result.blocked && result.last?.status === 'PENDING_PAYMENT') await this.preparePending(result.last);
    } catch {
      this.message.set('No se pudieron cargar los grupos.');
      this.tone.set('error');
    }
  }

  protected async enroll(): Promise<void> {
    const groupId = this.selected();
    if (!groupId) return;
    this.loading.set(true);
    try {
      const result = await this.api.enroll(groupId);
      await this.onLanguage(this.language());
      if (result.checkout) this.checkout.set(result.checkout);
      const notice = result.checkoutError ?? result.notice;
      this.tone.set(result.checkout ? 'ok' : 'error');
      this.message.set(notice);
      this.payerOpen.set(!result.checkout && payerDetailsMissing(notice));
    } catch {
      this.tone.set('error');
      this.message.set('No se pudo registrar la matrícula.');
    } finally {
      this.loading.set(false);
    }
  }

  protected clearPending(): void {
    this.pendingCart.set(null);
    this.checkout.set(null);
  }

  protected payPending(): Promise<void> {
    const last = this.last();
    return last ? this.preparePending(last) : Promise.resolve();
  }

  private async preparePending(enrollment: StudentEnrollment): Promise<void> {
    try {
      const data = await this.api.workspace();
      const payment = this.pendingPayment(data.payments, enrollment);
      if (!payment) {
        this.message.set('No encontré el cobro pendiente. Revisa Historial de pagos.');
        this.tone.set('error');
        this.pendingCart.set(null);
        return;
      }
      this.pendingCart.set({ product: payment.detail, amount: payment.amount, paymentId: payment.id });
    } catch {
      this.message.set('No se pudo preparar el cobro.');
      this.tone.set('error');
    }
  }

  private pendingPayment(payments: readonly StudentPayment[], enrollment: StudentEnrollment): StudentPayment | undefined {
    const owned = enrollment.paymentId ? payments.find((row) => row.id === enrollment.paymentId) : undefined;
    if (owned && owned.status !== 'CONFIRMED') return owned;
    return payments.find((row) => row.status === 'PENDING' && row.detail.includes(enrollment.groupCode));
  }

  protected async savedPayer(): Promise<void> {
    this.payerOpen.set(false);
    await this.confirmPending();
  }

  protected async confirmPending(): Promise<void> {
    const cart = this.pendingCart();
    if (!cart) return;
    this.loading.set(true);
    try {
      const session = await this.api.checkout(cart.paymentId);
      if (!session) {
        this.message.set('Este pago ya fue confirmado.');
        this.tone.set('ok');
        this.pendingCart.set(null);
        return;
      }
      this.checkout.set(session);
      this.message.set('Continúa en la pasarela para completar el pago.');
      this.tone.set('ok');
    } catch (error) {
      const notice = gatewayMessage(error);
      this.message.set(notice);
      this.tone.set('error');
      this.payerOpen.set(payerDetailsMissing(notice));
    } finally {
      this.loading.set(false);
    }
  }

  protected async wait(group: OfferedGroup): Promise<void> {
    try {
      await this.api.wait(group.id);
      this.tone.set('ok');
      this.message.set(`Se envió la solicitud para habilitar otro grupo en el horario de ${group.code}.`);
    } catch {
      this.tone.set('error');
      this.message.set('No se pudo enviar la solicitud.');
    }
  }

  private async boot(): Promise<void> {
    try {
      const workspace = await this.api.workspace();
      this.languages.set(workspace.languages);
      this.minStudents.set(workspace.minStudents || 30);
    } catch {
      this.message.set('No se pudo cargar el catálogo de idiomas.');
      this.tone.set('error');
    }
  }
}

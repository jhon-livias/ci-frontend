import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';

import { StudentWorkspaceService, type CheckoutSession, type StudentExam } from '../../data-access/student-workspace.service';
import { NiubizCheckoutComponent } from '../checkout/niubiz-checkout.component';
import { PayerDetailsDialogComponent, payerDetailsMissing } from '../checkout/payer-details-dialog.component';
import { PaymentSummaryComponent } from '../checkout/payment-summary.component';

@Component({
  selector: 'app-student-exams',
  imports: [DatePipe, NiubizCheckoutComponent, PayerDetailsDialogComponent, PaymentSummaryComponent],
  templateUrl: './student-exams.component.html',
})
export class StudentExamsComponent implements OnInit {
  private readonly api = inject(StudentWorkspaceService);
  protected readonly languages = signal<readonly string[]>([]);
  protected readonly language = signal('');
  protected readonly upcoming = signal<string | null>(null);
  protected readonly amount = signal<string | null>(null);
  protected readonly registered = signal<StudentExam | null>(null);
  protected readonly identity = signal({ documentNumber: '', name: '' });
  protected readonly message = signal('');
  protected readonly tone = signal<'ok' | 'error'>('ok');
  protected readonly checkout = signal<CheckoutSession | null>(null);
  protected readonly payerOpen = signal(false);
  private readonly paymentId = signal<string | null>(null);
  protected readonly loading = signal(false);

  ngOnInit(): void {
    void this.boot();
  }

  protected onSelectLanguage(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.language.set(value);
    void this.refreshDate(value);
  }

  protected clearLanguage(): void {
    this.language.set('');
    this.checkout.set(null);
  }

  protected async savedPayer(): Promise<void> {
    this.payerOpen.set(false);
    const paymentId = this.paymentId();
    if (!paymentId) {
      await this.register();
      return;
    }
    this.loading.set(true);
    try {
      const session = await this.api.checkout(paymentId);
      this.checkout.set(session);
      this.tone.set(session ? 'ok' : 'error');
      this.message.set(session ? 'Continúa en la pasarela para completar el pago.' : 'Este pago ya fue confirmado.');
    } catch {
      this.tone.set('error');
      this.message.set('No se pudo abrir la pasarela.');
    } finally {
      this.loading.set(false);
    }
  }

  protected async register(): Promise<void> {
    if (!this.language()) return;
    this.loading.set(true);
    try {
      const result = await this.api.registerExam(this.language());
      this.registered.set(result.exam);
      this.identity.set({ documentNumber: result.documentNumber, name: result.name });
      this.paymentId.set(result.paymentId);
      this.checkout.set(result.checkout);
      const notice = result.checkoutError ?? result.notice;
      this.tone.set(result.checkout ? 'ok' : 'error');
      this.message.set(notice);
      this.payerOpen.set(!result.checkout && payerDetailsMissing(notice));
    } catch {
      this.tone.set('error');
      this.message.set('No se pudo registrar el examen.');
    } finally {
      this.loading.set(false);
    }
  }

  private async boot(): Promise<void> {
    try {
      const [workspace, info] = await Promise.all([this.api.workspace(), this.api.examInfo()]);
      this.languages.set(workspace.languages);
      this.upcoming.set(info.upcoming);
      this.amount.set(info.amount);
    } catch {
      this.message.set('No se pudo cargar la información del examen.');
      this.tone.set('error');
    }
  }

  private async refreshDate(language: string): Promise<void> {
    try {
      const info = await this.api.examInfo(language);
      this.upcoming.set(info.upcoming);
      this.amount.set(info.amount);
    } catch {
      this.upcoming.set(null);
    }
  }
}

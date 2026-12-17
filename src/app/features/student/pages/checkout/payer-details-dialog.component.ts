import { Component, effect, inject, input, output, signal } from '@angular/core';

import { AccountProfileService } from '../../../account/data-access/account-profile.service';

export const payerDetailsMissing = (message: string): boolean => /dni/iu.test(message) && /direcci[oó]n/iu.test(message);

@Component({
  selector: 'app-payer-details-dialog',
  templateUrl: './payer-details-dialog.component.html',
})
export class PayerDetailsDialogComponent {
  private readonly profiles = inject(AccountProfileService);
  readonly open = input(false);
  readonly saved = output<void>();
  readonly closed = output<void>();
  protected readonly documentNumber = signal('');
  protected readonly email = signal('');
  protected readonly address = signal('');
  protected readonly saving = signal(false);
  protected readonly error = signal('');

  constructor() {
    effect(() => {
      if (!this.open()) return;
      this.error.set('');
      void this.load();
    });
  }

  protected async save(): Promise<void> {
    this.saving.set(true);
    this.error.set('');
    try {
      await this.profiles.updatePayer({
        documentNumber: this.documentNumber().trim(),
        personalEmail: this.email().trim(),
        address: this.address().trim(),
      });
      this.saved.emit();
    } catch (error) {
      this.error.set(this.profiles.message(error, 'No se pudieron guardar los datos.'));
    } finally {
      this.saving.set(false);
    }
  }

  private async load(): Promise<void> {
    try {
      const profile = await this.profiles.get();
      this.documentNumber.set(profile.documentNumber);
      this.email.set(profile.personalEmail || profile.email);
      this.address.set(profile.address);
    } catch {
      this.error.set('No se pudo cargar tu perfil.');
    }
  }
}

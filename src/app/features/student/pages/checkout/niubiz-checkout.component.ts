import { afterRenderEffect, Component, ElementRef, input, viewChild } from '@angular/core';

import type { CheckoutSession } from '../../data-access/student-workspace.service';

type ScriptPolicy = { createScriptURL: (input: string) => string };

let niubizPolicy: ScriptPolicy | null | undefined;

const niubizScriptUrl = (url: string): string => {
  const trusted = (window as Window & { trustedTypes?: { createPolicy: (name: string, rules: { createScriptURL: (input: string) => string }) => ScriptPolicy } }).trustedTypes;
  if (!trusted) return url;
  if (niubizPolicy === undefined) {
    try {
      niubizPolicy = trusted.createPolicy('niubiz', { createScriptURL: (input) => input });
    } catch {
      niubizPolicy = null;
    }
  }
  return (niubizPolicy ? niubizPolicy.createScriptURL(url) : url) as string;
};

@Component({
  selector: 'app-niubiz-checkout',
  template: `
    @if (session(); as current) {
      <form #niubizForm method="post" [action]="current.returnUrl" class="mt-4"></form>
      <p class="mt-2 text-xs text-gray-500">El formulario de la tarjeta lo muestra Niubiz. Esta aplicación no guarda el número ni el código de seguridad.</p>
    }
  `,
})
export class NiubizCheckoutComponent {
  readonly session = input<CheckoutSession | null>(null);
  private readonly form = viewChild<ElementRef<HTMLFormElement>>('niubizForm');

  constructor() {
    afterRenderEffect(() => {
      const current = this.session();
      const form = this.form()?.nativeElement;
      if (!current || !form) return;
      form.replaceChildren();
      const scope = window as Window & { VisanetCheckout?: unknown };
      delete scope.VisanetCheckout;
      const script = document.createElement('script');
      script.async = false;
      try {
        script.src = niubizScriptUrl(current.scriptUrl);
      } catch {
        form.textContent = 'No se pudo cargar el formulario de Niubiz. Recarga la página e inténtalo otra vez.';
        return;
      }
      script.setAttribute('data-sessiontoken', current.sessionKey);
      script.setAttribute('data-channel', 'web');
      script.setAttribute('data-merchantid', current.merchantId);
      script.setAttribute('data-purchasenumber', current.purchaseNumber);
      script.setAttribute('data-amount', current.amount);
      script.setAttribute('data-expirationminutes', '20');
      script.setAttribute('data-timeouturl', current.timeoutUrl);
      script.setAttribute('data-formbuttoncolor', '#a9002d');
      form.append(script);
    });
  }
}

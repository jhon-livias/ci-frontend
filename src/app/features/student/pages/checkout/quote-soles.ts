export interface SolesQuote {
  readonly base: string;
  readonly igv: string;
  readonly freight: string;
  readonly total: string;
  readonly currency: 'PEN';
}

/** Reparte el IGV incluido (18%) igual que la boleta: el total ya trae el impuesto. */
export const quoteSoles = (amount: string | null): SolesQuote | null => {
  if (!amount || !/^\d{1,5}\.\d{2}$/u.test(amount)) return null;
  const cents = Number(amount.replace('.', ''));
  if (!Number.isInteger(cents) || cents < 100) return null;
  const igvCents = Math.round((cents * 18) / 118);
  const money = (value: number): string => (value / 100).toFixed(2);
  return { base: money(cents - igvCents), igv: money(igvCents), freight: '0.00', total: amount, currency: 'PEN' };
};

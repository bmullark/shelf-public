/** Money helpers for the cost-splitting ledger. Amounts are integer minor units (cents). */

/** Currencies offered for a group's kitty (any ISO 4217 code is accepted by the API). */
export const KITTY_CURRENCIES = ['EUR', 'GBP', 'USD', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'CAD', 'AUD'] as const;

const fractionDigits = (currency: string): number => {
  try {
    return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
  } catch {
    return 2;
  }
};

/** `1234, 'EUR'` → `€12.34` (in the viewer's locale). */
export function formatMoney(minor: number, currency = 'EUR', locale?: string): string {
  const digits = fractionDigits(currency);
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(minor / 10 ** digits);
}

/**
 * Reads what someone typed (`12`, `12.5`, `12,50`, `1.234,56`, `1,234.56`) as minor units.
 * Returns null for anything that is not a positive amount.
 */
export function parseMoney(text: string, currency = 'EUR'): number | null {
  const raw = text.replace(/[\s€$£]/g, '');
  if (!/^\d[\d.,]*$/.test(raw)) return null;
  const lastSep = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','));
  const decimals = lastSep === -1 ? '' : raw.slice(lastSep + 1);
  const isDecimal = lastSep !== -1 && decimals.length >= 1 && decimals.length <= 2;
  const whole = (isDecimal ? raw.slice(0, lastSep) : raw).replace(/[.,]/g, '');
  const digits = fractionDigits(currency);
  const minor = Number(whole) * 10 ** digits + (isDecimal ? Math.round(Number(decimals.padEnd(digits, '0').slice(0, digits))) : 0);
  return Number.isFinite(minor) && minor > 0 ? minor : null;
}

/** Equal shares exactly as the server computes them: leftover cents go to the lowest ids. */
export function evenShares(amount: number, userIds: string[]): Record<string, number> {
  const ids = [...new Set(userIds)];
  if (!ids.length) return {};
  const base = Math.floor(amount / ids.length);
  const extra = new Set([...ids].sort().slice(0, amount - base * ids.length));
  return Object.fromEntries(ids.map((id) => [id, base + (extra.has(id) ? 1 : 0)]));
}

/** Minor units back to an editable string: `1234` → `12.34`. */
export const toAmountText = (minor: number, currency = 'EUR'): string => {
  const digits = fractionDigits(currency);
  return (minor / 10 ** digits).toFixed(digits);
};

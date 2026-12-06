/** Checks a stock form quantity the same way the backend will (it stays the final check). */
export function quantityError(value: string, kind: 'in' | 'use' | 'waste' | 'set', unit: string, balance: number | null): string | null {
  const text = value.trim();
  if (!text) return 'Enter the quantity.';
  const n = Number(text);
  if (!Number.isFinite(n)) return 'Enter a number.';
  if (kind === 'in') return Number.isInteger(n) && n > 0 ? null : 'Enter a whole number above 0.';
  if (kind === 'set') return n >= 0 ? null : 'Cannot be negative.';
  if (n <= 0) return 'Must be more than 0.';
  const inKg = unit === 'g' ? n / 1000 : n;
  if (balance === null || inKg > balance + 1e-9) return `Not enough stock (balance ${balance ?? 0}).`;
  return null;
}

const formatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'TWD',
  currencyDisplay: 'symbol',
  maximumFractionDigits: 0,
});

/** 2999 → "NT$2,999" */
export function formatPrice(amount: number): string {
  return formatter.format(amount);
}

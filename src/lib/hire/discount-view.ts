export type AppliedDiscountView = {
  discountPercent: number;
  label: string;
  statusLabel: string;
};

export function discountStatusLabel(discountPercent: number) {
  if (discountPercent >= 100) return '100% discount applied · Subscription free';
  return `${discountPercent}% discount applied`;
}

export function discountedAmount(amount: number, discountPercent: number) {
  const percent = Math.min(100, Math.max(0, Math.round(discountPercent)));
  return Math.round(amount * (100 - percent) / 100);
}

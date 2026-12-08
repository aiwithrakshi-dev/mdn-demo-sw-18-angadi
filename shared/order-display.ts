/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
export function variantLabel(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value) || 'Standard';
  if (Array.isArray(value)) return value.map(variantLabel).join(' · ') || 'Standard';
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([key, item]) => `${key}: ${variantLabel(item)}`).join(' · ') || 'Standard';
  }
  return 'Standard';
}
export function itemQuantity(item: Record<string, unknown>): number {
  const qty = Number(item.qty ?? item.quantity ?? 1);
  return Number.isFinite(qty) && qty > 0 ? qty : 1;
}
export function itemTotalPaise(item: Record<string, unknown>): number {
  const total = item.total ?? item.totalPaise;
  if (total !== undefined && Number.isFinite(Number(total))) return Number(total);
  const price = Number(item.pricePaise ?? item.price_paise ?? item.price ?? 0);
  return (Number.isFinite(price) ? price : 0) * itemQuantity(item);
}

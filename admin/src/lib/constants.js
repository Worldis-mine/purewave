export const ORDER_STATUSES = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export const PAYMENT_STATUSES = ['pending', 'paid', 'failed', 'refunded'];

export const DEALER_STATUSES = ['pending', 'approved', 'rejected'];

export const SERVICE_STATUSES = [
  'open',
  'assigned',
  'in_progress',
  'completed',
  'cancelled',
];

export const PRODUCT_CATEGORIES = [
  { id: 'water-purifiers', label: 'Water Purifiers' },
  { id: 'water-dispensers', label: 'Water Dispensers' },
  { id: 'pumps', label: 'Pumps' },
  { id: 'filters', label: 'Filters' },
  { id: 'spare-parts', label: 'Spare Parts' },
];

export function getCategoryLabel(id) {
  return PRODUCT_CATEGORIES.find((c) => c.id === id)?.label || id || 'Uncategorized';
}

export function resolveAdminImageUrl(imageUrl, productId) {
  const url = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  const localId = url.startsWith('local:')
    ? url.slice('local:'.length)
    : productId;
  if (localId) {
    return `/products/${localId}.jpg`;
  }
  return '';
}

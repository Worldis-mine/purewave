export const APP_INFO = {
  name: 'PureWave',
  tagline: 'Pure Water. Smarter Living.',
  version: '1.0.0',
  scheme: 'purewave',
  supportEmail: 'support@purewave.in',
  supportPhone: '+91 98765 43210',
  location: 'Saidapet, Chennai',
};

export const USER_ROLES = {
  CUSTOMER: 'customer',
  DEALER: 'dealer',
  ADMIN: 'admin',
};

export const DEALER_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const ORDER_STATUS = {
  PLACED: 'placed',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

export const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

export const SERVICE_STATUS = {
  OPEN: 'open',
  ASSIGNED: 'assigned',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const PRODUCT_CATEGORIES = [
  { id: 'all', label: 'All', icon: 'grid-outline' },
  { id: 'water-purifiers', label: 'Water Purifiers', icon: 'water-outline' },
  { id: 'water-dispensers', label: 'Water Dispensers', icon: 'cube-outline' },
  { id: 'pumps', label: 'Pumps', icon: 'speedometer-outline' },
  { id: 'filters', label: 'Filters', icon: 'funnel-outline' },
  { id: 'spare-parts', label: 'Spare Parts', icon: 'construct-outline' },
];

export const SERVICE_TYPES = [
  'New Installation',
  'Routine Filter Service',
  'RO Membrane Replacement',
  'Leakage / Repair',
  'Annual Maintenance (AMC)',
  'Water Quality / TDS Check',
];

export const STORAGE_KEYS = {
  THEME_MODE: '@purewave/theme_mode',
  CART_CUSTOMER: '@purewave/cart_customer',
  CART_DEALER: '@purewave/cart_dealer',
};

export const THEME_MODES = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
};

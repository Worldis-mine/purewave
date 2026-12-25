export function formatCurrency(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) {
    return '₹0';
  }
  const rounded = Math.round(value);
  const abs = Math.abs(rounded).toString();
  const lastThree = abs.slice(-3);
  const otherDigits = abs.slice(0, -3);
  const formatted =
    otherDigits.length > 0
      ? `${otherDigits.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${lastThree}`
      : lastThree;
  return `${rounded < 0 ? '-' : ''}₹${formatted}`;
}

export function formatDate(value) {
  if (!value) {
    return '—';
  }
  const date = typeof value?.toDate === 'function' ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function getInitials(name) {
  if (!name || typeof name !== 'string') {
    return 'CF';
  }
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'CF';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

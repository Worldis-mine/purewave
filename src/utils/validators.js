const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

export function isValidEmail(email) {
  if (typeof email !== 'string') {
    return false;
  }
  return EMAIL_REGEX.test(email.trim());
}

export function normalizePhone(phone) {
  if (typeof phone !== 'string') {
    return '';
  }
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits;
}

export function isValidPhone(phone) {
  return PHONE_REGEX.test(normalizePhone(phone));
}

export function isValidPassword(password) {
  return typeof password === 'string' && password.length >= 6;
}

export function validateRequired(value, label) {
  if (typeof value !== 'string' || !value.trim()) {
    return `${label} is required.`;
  }
  return '';
}

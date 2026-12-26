const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || '').replace(
  /\/+$/,
  ''
);
const RAZORPAY_KEY_ID = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID?.trim() || '';

export const isRazorpayConfigured = Boolean(API_BASE_URL && RAZORPAY_KEY_ID);
export const isApiConfigured = Boolean(API_BASE_URL);

export async function createRazorpayOrder({ orderId, amount, customerEmail }) {
  if (!isRazorpayConfigured) {
    throw new Error(
      'Razorpay Test Mode requires EXPO_PUBLIC_API_BASE_URL and EXPO_PUBLIC_RAZORPAY_KEY_ID in .env.'
    );
  }
  const res = await fetch(`${API_BASE_URL}/api/razorpay/create-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId, amount, customerEmail }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || 'Could not initialize Razorpay order.');
  }
  return data;
}

export async function verifyRazorpayPayment({
  orderId,
  amount,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) {
  const res = await fetch(`${API_BASE_URL}/api/razorpay/verify-payment`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      orderId,
      amount,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.verified) {
    throw new Error(data?.error || 'Server payment verification failed.');
  }
  return data;
}

export async function checkRazorpayOrderStatus({ orderId, razorpayOrderId }) {
  if (!isApiConfigured || !orderId || !razorpayOrderId) {
    return { paid: false };
  }
  try {
    const res = await fetch(`${API_BASE_URL}/api/razorpay/check-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId, razorpayOrderId }),
    });
    const data = await res.json().catch(() => ({}));
    return res.ok ? data : { paid: false };
  } catch {
    return { paid: false };
  }
}

import { applyCors, readJsonBody } from '../_utils.js';

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    res.status(503).json({
      error: 'Razorpay server keys are not configured in Vercel environment variables.',
    });
    return;
  }

  const body = readJsonBody(req);
  const amountRupees = Number(body.amount);
  const orderId = String(body.orderId || '').trim();

  if (!Number.isFinite(amountRupees) || amountRupees <= 0) {
    res.status(400).json({ error: 'Invalid payment amount.' });
    return;
  }
  if (!orderId) {
    res.status(400).json({ error: 'orderId is required.' });
    return;
  }

  const amountPaise = Math.round(amountRupees * 100);
  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  try {
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: 'INR',
        receipt: orderId.slice(0, 40),
        notes: {
          purewaveOrderId: orderId,
          customerEmail: String(body.customerEmail || ''),
        },
      }),
    });

    const data = await response.json();
    if (!response.ok) {
      res.status(response.status).json({
        error: data?.error?.description || 'Failed to create Razorpay order.',
      });
      return;
    }

    res.status(200).json({
      razorpayOrderId: data.id,
      amount: data.amount,
      currency: data.currency,
      keyId,
    });
  } catch (err) {
    res.status(500).json({ error: err?.message || 'Razorpay order creation failed.' });
  }
}

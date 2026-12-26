import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

import { applyCors, readJsonBody } from '../_utils.js';

function getServiceAccount() {
  const rawCreds = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!rawCreds) return null;
  const creds = JSON.parse(rawCreds);
  if (typeof creds.private_key === 'string') {
    creds.private_key = creds.private_key.replace(/\\n/g, '\n');
  }
  return creds;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    res.status(503).json({ error: 'Razorpay server keys are not configured.' });
    return;
  }

  const body = readJsonBody(req);
  const orderId = String(body.orderId || '').trim();
  const razorpayOrderId = String(body.razorpayOrderId || '').trim();
  if (!orderId || !razorpayOrderId) {
    res.status(400).json({ error: 'orderId and razorpayOrderId are required.' });
    return;
  }

  const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

  try {
    const orderRes = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}`,
      { headers: { Authorization: `Basic ${authHeader}` } }
    );
    const rzpOrder = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok) {
      res.status(orderRes.status).json({ paid: false, error: 'Could not verify Razorpay order.' });
      return;
    }

    const receiptMatch =
      rzpOrder.receipt === orderId.slice(0, 40) ||
      rzpOrder.notes?.purewaveOrderId === orderId;
    if (!receiptMatch) {
      res.status(400).json({ paid: false, error: 'Order reference mismatch.' });
      return;
    }

    const payRes = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(razorpayOrderId)}/payments`,
      { headers: { Authorization: `Basic ${authHeader}` } }
    );
    const payData = await payRes.json().catch(() => ({}));
    const validPayment = (payData.items || []).find(
      (p) => p.status === 'captured' || p.status === 'authorized'
    );

    if (!validPayment && rzpOrder.status !== 'paid') {
      res.status(200).json({ paid: false });
      return;
    }

    const paymentId = validPayment?.id || `rzp_${razorpayOrderId}`;
    const creds = getServiceAccount();
    let serverUpdated = false;

    if (creds) {
      if (getApps().length === 0) {
        initializeApp({ credential: cert(creds) });
      }
      const db = getFirestore();
      const orderRef = db.collection('orders').doc(orderId);
      const orderSnap = await orderRef.get();
      if (orderSnap.exists) {
        const orderData = orderSnap.data();
        const batch = db.batch();
        batch.set(
          db.collection('payments').doc(paymentId),
          {
            paymentId,
            razorpayOrderId,
            orderId,
            userId: orderData.userId,
            amount: Number(rzpOrder.amount_paid || rzpOrder.amount || 0) / 100,
            currency: rzpOrder.currency || 'INR',
            gateway: 'razorpay_test',
            status: 'paid',
            verifiedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        batch.update(orderRef, {
          paymentId,
          razorpayOrderId,
          paymentStatus: 'paid',
          orderStatus:
            orderData.orderStatus === 'placed' ? 'confirmed' : orderData.orderStatus,
          updatedAt: FieldValue.serverTimestamp(),
        });
        batch.set(
          db.collection('notifications').doc(`PAY-${paymentId}`),
          {
            userId: orderData.userId,
            type: 'payment_status',
            orderId,
            title: 'Payment Verified',
            body: `Payment ${paymentId} verified for order ${orderId}.`,
            isRead: false,
            createdAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        );
        await batch.commit();
        serverUpdated = true;
      }
    }

    res.status(200).json({
      paid: true,
      serverUpdated,
      paymentId,
      razorpayOrderId,
      orderId,
    });
  } catch (err) {
    res.status(500).json({ paid: false, error: err?.message || 'Order status check failed.' });
  }
}

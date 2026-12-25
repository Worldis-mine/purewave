import crypto from 'node:crypto';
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

async function updateFirestoreAfterVerification({
  orderId,
  razorpayOrderId,
  razorpayPaymentId,
  amount,
}) {
  const creds = getServiceAccount();
  if (!creds) {
    return false;
  }

  if (getApps().length === 0) {
    initializeApp({
      credential: cert(creds),
    });
  }

  const db = getFirestore();
  const orderRef = db.collection('orders').doc(orderId);
  const orderSnap = await orderRef.get();
  if (!orderSnap.exists) {
    throw new Error(`Order ${orderId} not found in Firestore.`);
  }

  const orderData = orderSnap.data();
  const batch = db.batch();

  batch.set(db.collection('payments').doc(razorpayPaymentId), {
    paymentId: razorpayPaymentId,
    razorpayOrderId,
    orderId,
    userId: orderData.userId,
    amount: Number(amount || orderData.total || 0),
    currency: 'INR',
    gateway: 'razorpay_test',
    status: 'paid',
    verifiedAt: FieldValue.serverTimestamp(),
  });

  batch.update(orderRef, {
    paymentId: razorpayPaymentId,
    razorpayOrderId,
    paymentStatus: 'paid',
    orderStatus:
      orderData.orderStatus === 'placed' ? 'confirmed' : orderData.orderStatus,
    updatedAt: FieldValue.serverTimestamp(),
  });

  batch.set(db.collection('notifications').doc(`PAY-${razorpayPaymentId}`), {
    userId: orderData.userId,
    type: 'payment_status',
    orderId,
    title: 'Payment Verified',
    body: `Payment ${razorpayPaymentId} verified for order ${orderId}.`,
    isRead: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();
  return true;
}

export default async function handler(req, res) {
  if (applyCors(req, res)) return;
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret) {
    res.status(503).json({
      error: 'RAZORPAY_KEY_SECRET is not configured on the server.',
    });
    return;
  }

  const body = readJsonBody(req);
  const orderId = String(body.orderId || '').trim();
  const razorpayOrderId = String(body.razorpay_order_id || '').trim();
  const razorpayPaymentId = String(body.razorpay_payment_id || '').trim();
  const razorpaySignature = String(body.razorpay_signature || '').trim();

  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    res.status(400).json({ error: 'Missing required payment verification fields.' });
    return;
  }

  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const sigBuf = Buffer.from(razorpaySignature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  const verified =
    sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

  if (!verified) {
    res.status(400).json({
      verified: false,
      error: 'Payment signature verification failed.',
    });
    return;
  }

  try {
    const serverUpdated = await updateFirestoreAfterVerification({
      orderId,
      razorpayOrderId,
      razorpayPaymentId,
      amount: body.amount,
    });
    res.status(200).json({
      verified: true,
      serverUpdated,
      paymentId: razorpayPaymentId,
      razorpayOrderId,
      orderId,
    });
  } catch (err) {
    res.status(500).json({
      verified: true,
      serverUpdated: false,
      error: err?.message || 'Signature valid, but Firestore update failed.',
    });
  }
}

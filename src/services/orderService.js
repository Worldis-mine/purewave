import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

import { ORDER_STATUS, PAYMENT_STATUS, USER_ROLES } from '../constants/app';
import { db, isFirebaseConfigured } from './firebase';

function ensureConfigured() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured yet.');
  }
}

export function generateOrderId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PW-${y}${m}${d}-${rand}`;
}

export async function createCustomerOrder({
  user,
  profile,
  items,
  subtotal,
  deliveryFee,
  total,
  address,
  notes = '',
  paymentMethod = 'cod',
  saveAddress = false,
}) {
  ensureConfigured();
  if (!user?.uid) {
    throw new Error('You must be signed in to place an order.');
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Your cart is empty.');
  }

  const orderId = generateOrderId();
  const normalizedItems = items.map((item) => {
    const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
    const unitPrice = Number(item.unitPrice || 0);
    return {
      productId: item.productId,
      sku: item.sku || '',
      name: item.name,
      category: item.category || '',
      imageUrl: item.imageUrl || '',
      unitPrice,
      quantity: qty,
      lineTotal: unitPrice * qty,
    };
  });

  const orderPayload = {
    orderId,
    userId: user.uid,
    userRole: USER_ROLES.CUSTOMER,
    customerName: address.fullName.trim(),
    customerEmail: profile?.email || user.email || '',
    customerPhone: address.phone.trim(),
    items: normalizedItems,
    itemCount: normalizedItems.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: Number(subtotal || 0),
    deliveryFee: Number(deliveryFee || 0),
    total: Number(total || 0),
    address: {
      fullName: address.fullName.trim(),
      phone: address.phone.trim(),
      line1: address.line1.trim(),
      landmark: (address.landmark || '').trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      pincode: address.pincode.trim(),
      latitude: address.latitude ?? null,
      longitude: address.longitude ?? null,
    },
    notes: notes.trim(),
    paymentMethod,
    paymentId: null,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.PLACED,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'orders', orderId), orderPayload);

  if (saveAddress) {
    try {
      await updateDoc(doc(db, 'customers', user.uid), {
        savedAddresses: arrayUnion({
          id: `addr-${Date.now()}`,
          ...orderPayload.address,
        }),
        updatedAt: serverTimestamp(),
      });
    } catch {
    }
  }

  return orderPayload;
}

export async function createDealerBulkOrder({
  user,
  profile,
  dealerProfile,
  items,
  subtotal,
  retailEquivalent,
  totalSavings,
  freightFee,
  total,
  address,
  poNumber = '',
  notes = '',
  paymentMethod = 'wholesale_invoice_pending',
}) {
  ensureConfigured();
  if (!user?.uid) {
    throw new Error('You must be signed in as an approved dealer.');
  }
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Your bulk cart is empty.');
  }

  for (const item of items) {
    const qty = Math.floor(Number(item.quantity || 0));
    const minQty = Math.max(1, Number(item.minBulkQty || 1));
    if (qty < minQty) {
      throw new Error(
        `${item.name} requires a minimum order quantity of ${minQty} units.`
      );
    }
  }

  const orderId = generateOrderId().replace(/^PW-/, 'PW-B2B-');
  const normalizedItems = items.map((item) => {
    const qty = Math.max(1, Math.floor(Number(item.quantity || 1)));
    const unitPrice = Number(item.unitPrice || 0);
    const retailPrice = Number(item.retailPrice || unitPrice);
    return {
      productId: item.productId,
      sku: item.sku || '',
      name: item.name,
      category: item.category || '',
      imageUrl: item.imageUrl || '',
      unitPrice,
      retailPrice,
      minBulkQty: Math.max(1, Number(item.minBulkQty || 1)),
      quantity: qty,
      lineTotal: unitPrice * qty,
    };
  });

  const orderPayload = {
    orderId,
    userId: user.uid,
    userRole: USER_ROLES.DEALER,
    pricingTier: 'wholesale',
    businessName: (dealerProfile?.businessName || profile?.businessName || '').trim(),
    gstNumber: (dealerProfile?.gstNumber || '').trim().toUpperCase(),
    poNumber: poNumber.trim(),
    customerName: address.fullName.trim(),
    customerEmail: profile?.email || user.email || '',
    customerPhone: address.phone.trim(),
    items: normalizedItems,
    itemCount: normalizedItems.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: Number(subtotal || 0),
    retailEquivalent: Number(retailEquivalent || subtotal || 0),
    totalSavings: Number(totalSavings || 0),
    deliveryFee: Number(freightFee || 0),
    total: Number(total || 0),
    address: {
      fullName: address.fullName.trim(),
      phone: address.phone.trim(),
      line1: address.line1.trim(),
      landmark: (address.landmark || '').trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      pincode: address.pincode.trim(),
      latitude: address.latitude ?? null,
      longitude: address.longitude ?? null,
    },
    notes: notes.trim(),
    paymentMethod,
    paymentId: null,
    paymentStatus: PAYMENT_STATUS.PENDING,
    orderStatus: ORDER_STATUS.PLACED,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'orders', orderId), orderPayload);
  return orderPayload;
}

export async function fetchCustomerAddresses(uid) {
  if (!isFirebaseConfigured || !db || !uid) {
    return [];
  }
  const snap = await getDoc(doc(db, 'customers', uid));
  if (!snap.exists()) {
    return [];
  }
  const list = snap.data()?.savedAddresses;
  return Array.isArray(list) ? list : [];
}

export function subscribeToCustomerAddresses(uid, onNext) {
  if (!isFirebaseConfigured || !db || !uid) {
    onNext([]);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'customers', uid),
    (snap) => {
      const list = snap.exists() ? snap.data()?.savedAddresses : [];
      onNext(Array.isArray(list) ? list : []);
    },
    () => onNext([])
  );
}

export async function deleteCustomerAddress(uid, addresses, addressId) {
  ensureConfigured();
  const next = (addresses || []).filter((addr) => addr.id !== addressId);
  await updateDoc(doc(db, 'customers', uid), {
    savedAddresses: next,
    updatedAt: serverTimestamp(),
  });
  return next;
}

export function subscribeToUserOrders(uid, { onNext, onError }) {
  if (!isFirebaseConfigured || !db || !uid) {
    onNext([]);
    return () => {};
  }

  const q = query(collection(db, 'orders'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => ({ ...docSnap.data(), orderId: docSnap.data().orderId || docSnap.id }))
        .sort((a, b) => {
          const ta = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
          const tb = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
          return tb - ta;
        });
      onNext(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function subscribeToOrderById(orderId, { onNext, onError }) {
  if (!isFirebaseConfigured || !db || !orderId) {
    onNext(null);
    return () => {};
  }
  return onSnapshot(
    doc(db, 'orders', orderId),
    (snap) => {
      onNext(snap.exists() ? { ...snap.data(), orderId: snap.data().orderId || snap.id } : null);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

export function getOrderStatusTone(status) {
  switch (status) {
    case ORDER_STATUS.DELIVERED:
      return 'success';
    case ORDER_STATUS.SHIPPED:
    case ORDER_STATUS.PROCESSING:
    case ORDER_STATUS.CONFIRMED:
      return 'primary';
    case ORDER_STATUS.CANCELLED:
      return 'danger';
    case ORDER_STATUS.PLACED:
    default:
      return 'warning';
  }
}

export function getPaymentStatusTone(status) {
  switch (status) {
    case PAYMENT_STATUS.PAID:
      return 'success';
    case PAYMENT_STATUS.FAILED:
      return 'danger';
    case PAYMENT_STATUS.REFUNDED:
      return 'neutral';
    case PAYMENT_STATUS.PENDING:
    default:
      return 'warning';
  }
}

export function formatStatusLabel(status) {
  if (!status || typeof status !== 'string') {
    return 'Unknown';
  }
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';

import { SERVICE_STATUS } from '../constants/app';
import { db, isFirebaseConfigured } from './firebase';

function makeBookingId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `PW-SRV-${y}${m}${d}-${rand}`;
}

export async function createServiceRequest({
  user,
  profile,
  productName,
  issueType,
  preferredDate,
  address,
  notes = '',
}) {
  if (!isFirebaseConfigured || !db || !user?.uid) {
    throw new Error('Please sign in to book a service visit.');
  }
  const bookingId = makeBookingId();
  const payload = {
    bookingId,
    userId: user.uid,
    customerName: profile?.name || user.displayName || 'Customer',
    customerEmail: profile?.email || user.email || '',
    customerPhone: profile?.phone || '',
    productName: productName.trim(),
    issueType,
    preferredDate: preferredDate.trim(),
    address: {
      line1: address.line1.trim(),
      city: address.city.trim(),
      state: address.state.trim(),
      pincode: address.pincode.trim(),
      latitude: address.latitude ?? null,
      longitude: address.longitude ?? null,
    },
    notes: notes.trim(),
    adminNote: '',
    status: SERVICE_STATUS.OPEN,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'serviceRequests', bookingId), payload);
  return payload;
}

export function subscribeToUserServiceRequests(uid, { onNext, onError }) {
  if (!isFirebaseConfigured || !db || !uid) {
    onNext([]);
    return () => {};
  }
  const q = query(collection(db, 'serviceRequests'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...d.data(), bookingId: d.data().bookingId || d.id }))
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

export function getServiceStatusTone(status) {
  switch (status) {
    case SERVICE_STATUS.COMPLETED:
      return 'success';
    case SERVICE_STATUS.ASSIGNED:
    case SERVICE_STATUS.IN_PROGRESS:
      return 'primary';
    case SERVICE_STATUS.CANCELLED:
      return 'danger';
    default:
      return 'warning';
  }
}

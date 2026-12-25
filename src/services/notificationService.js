import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';

import { db, isFirebaseConfigured } from './firebase';

export function subscribeToUserNotifications(uid, { onNext, onError }) {
  if (!isFirebaseConfigured || !db || !uid) {
    onNext([]);
    return () => {};
  }

  const q = query(collection(db, 'notifications'), where('userId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...d.data(), id: d.id }))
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

export async function markNotificationRead(notificationId) {
  if (!isFirebaseConfigured || !db || !notificationId) return;
  await updateDoc(doc(db, 'notifications', notificationId), {
    isRead: true,
    readAt: serverTimestamp(),
  });
}

export async function markAllNotificationsRead(notifications) {
  if (!isFirebaseConfigured || !db) return;
  const unread = (notifications || []).filter((n) => !n.isRead && n.id);
  if (unread.length === 0) return;
  const batch = writeBatch(db);
  unread.forEach((n) => {
    batch.update(doc(db, 'notifications', n.id), {
      isRead: true,
      readAt: serverTimestamp(),
    });
  });
  await batch.commit();
}

import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { db } from '../lib/firebase';
import { formatLabel, toMillis } from '../lib/formatters';
import { useAuth } from './AuthContext';

const AdminDataContext = createContext(null);

function makeNotificationRef(prefix) {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return doc(db, 'notifications', `${prefix}-${Date.now()}-${rand}`);
}

async function notifyUserExternal({ userId, phone = '', title, body, data = {} }) {
  if (!userId || !title || !body) return;
  try {
    let fcmToken = '';
    let resolvedPhone = phone;
    try {
      const userSnap = await getDoc(doc(db, 'users', userId));
      if (userSnap.exists()) {
        const userData = userSnap.data();
        fcmToken = String(userData.fcmToken || '').trim();
        if (!resolvedPhone) {
          resolvedPhone = String(userData.phone || '').trim();
        }
      }
    } catch {
    }

    const tasks = [];
    if (fcmToken) {
      tasks.push(
        fetch('/api/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ to: fcmToken, title, body, data }),
        }).catch(() => {})
      );
    }
    if (resolvedPhone) {
      tasks.push(
        fetch('/api/sms/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone: resolvedPhone, message: `${title}: ${body}` }),
        }).catch(() => {})
      );
    }
    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  } catch {
  }
}

export function AdminDataProvider({ children }) {
  const { isAdmin, user } = useAuth();

  const [orders, setOrders] = useState([]);
  const [dealers, setDealers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [dealerPricing, setDealerPricing] = useState({});
  const [serviceRequests, setServiceRequests] = useState([]);
  const [syncReady, setSyncReady] = useState(false);
  const [syncError, setSyncError] = useState('');
  const [lastUpdatedAt, setLastUpdatedAt] = useState(null);
  const [newOrderIds, setNewOrderIds] = useState(() => new Set());
  const seenOrdersRef = useRef(null);

  useEffect(() => {
    if (!isAdmin || !db) {
      setOrders([]);
      setDealers([]);
      setCustomers([]);
      setProducts([]);
      setDealerPricing({});
      setServiceRequests([]);
      setSyncReady(false);
      setSyncError('');
      seenOrdersRef.current = null;
      return undefined;
    }

    const markSynced = () => {
      setLastUpdatedAt(new Date());
      setSyncError('');
    };
    const handleErr = (label) => (err) => {
      setSyncError(`${label}: ${err?.message || 'Sync error'}`);
    };

    const unsubs = [];

    unsubs.push(
      onSnapshot(
        collection(db, 'orders'),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...d.data(), orderId: d.data().orderId || d.id }))
            .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));

          if (seenOrdersRef.current === null) {
            seenOrdersRef.current = new Set(list.map((o) => o.orderId));
          } else {
            const incoming = list
              .filter((o) => !seenOrdersRef.current.has(o.orderId))
              .map((o) => o.orderId);
            if (incoming.length > 0) {
              incoming.forEach((id) => seenOrdersRef.current.add(id));
              setNewOrderIds((prev) => new Set([...prev, ...incoming]));
            }
          }

          setOrders(list);
          setSyncReady(true);
          markSynced();
        },
        handleErr('Orders')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'dealers'),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...d.data(), uid: d.data().uid || d.id }))
            .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
          setDealers(list);
          markSynced();
        },
        handleErr('Dealers')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'customers'),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...d.data(), uid: d.data().uid || d.id }))
            .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
          setCustomers(list);
          markSynced();
        },
        handleErr('Customers')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'products'),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...d.data(), productId: d.data().productId || d.id }))
            .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
          setProducts(list);
          markSynced();
        },
        handleErr('Products')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'dealerPricing'),
        (snap) => {
          const map = {};
          snap.docs.forEach((d) => {
            map[d.id] = d.data();
          });
          setDealerPricing(map);
          markSynced();
        },
        handleErr('Dealer Pricing')
      )
    );

    unsubs.push(
      onSnapshot(
        collection(db, 'serviceRequests'),
        (snap) => {
          const list = snap.docs
            .map((d) => ({ ...d.data(), bookingId: d.data().bookingId || d.id }))
            .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
          setServiceRequests(list);
          markSynced();
        },
        handleErr('Service Requests')
      )
    );

    return () => unsubs.forEach((fn) => fn());
  }, [isAdmin]);

  const updateOrder = useCallback(
    async (orderId, updates) => {
      const target = orders.find((o) => o.orderId === orderId);
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', orderId), {
        ...updates,
        updatedAt: serverTimestamp(),
      });

      let alertPayload = null;
      if (target?.userId && (updates.orderStatus || updates.paymentStatus)) {
        const title = updates.orderStatus
          ? `Order ${formatLabel(updates.orderStatus)}`
          : `Payment ${formatLabel(updates.paymentStatus)}`;
        const body = updates.orderStatus
          ? `Your order ${orderId} is now ${formatLabel(updates.orderStatus)}.`
          : `Payment status for ${orderId} updated to ${formatLabel(updates.paymentStatus)}.`;
        batch.set(makeNotificationRef('ORD'), {
          userId: target.userId,
          type: updates.orderStatus ? 'order_status' : 'payment_status',
          orderId,
          title,
          body,
          isRead: false,
          createdAt: serverTimestamp(),
        });
        alertPayload = {
          userId: target.userId,
          phone: target.address?.phone || '',
          title,
          body,
          data: { orderId },
        };
      }

      await batch.commit();
      if (alertPayload) {
        notifyUserExternal(alertPayload);
      }
    },
    [orders]
  );

  const approveDealer = useCallback(
    async (uid) => {
      const target = dealers.find((d) => d.uid === uid);
      const title = 'Dealer Account Approved';
      const body =
        'Welcome to PureWave Wholesale! Partner pricing and bulk MOQ ordering are now unlocked.';
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        dealerStatus: 'approved',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'dealers', uid), {
        dealerStatus: 'approved',
        rejectionReason: '',
        reviewedBy: user?.uid || null,
        reviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(makeNotificationRef('DLR'), {
        userId: uid,
        type: 'dealer_approval',
        title,
        body,
        isRead: false,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      notifyUserExternal({
        userId: uid,
        phone: target?.phone || '',
        title,
        body,
        data: { type: 'dealer_approval', status: 'approved' },
      });
    },
    [dealers, user?.uid]
  );

  const rejectDealer = useCallback(
    async (uid, reason = '') => {
      const target = dealers.find((d) => d.uid === uid);
      const cleanReason = reason.trim();
      const title = 'Dealer Application Rejected';
      const body = cleanReason
        ? `Your dealer request was declined: ${cleanReason}`
        : 'Your dealer request was declined by the admin team. Contact PureWave support for details.';
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', uid), {
        dealerStatus: 'rejected',
        updatedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'dealers', uid), {
        dealerStatus: 'rejected',
        rejectionReason: cleanReason,
        reviewedBy: user?.uid || null,
        reviewedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(makeNotificationRef('DLR'), {
        userId: uid,
        type: 'dealer_approval',
        title,
        body,
        isRead: false,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      notifyUserExternal({
        userId: uid,
        phone: target?.phone || '',
        title,
        body,
        data: { type: 'dealer_approval', status: 'rejected' },
      });
    },
    [dealers, user?.uid]
  );

  const saveProduct = useCallback(async (payload, isEdit = false) => {
    const productId = payload.productId.trim();
    const { wholesalePrice, minBulkQty, ...publicFields } = payload;

    const batch = writeBatch(db);
    batch.set(
      doc(db, 'products', productId),
      {
        ...publicFields,
        productId,
        retailPrice: Number(publicFields.retailPrice),
        stock: Number(publicFields.stock),
        minBulkQty: Number(minBulkQty || 1),
        isActive: publicFields.isActive !== false,
        updatedAt: serverTimestamp(),
        ...(isEdit ? {} : { createdAt: serverTimestamp() }),
      },
      { merge: true }
    );

    batch.set(
      doc(db, 'dealerPricing', productId),
      {
        productId,
        wholesalePrice: Number(wholesalePrice),
        minBulkQty: Number(minBulkQty || 1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    await batch.commit();
  }, []);

  const toggleProductActive = useCallback(async (productId, nextActive) => {
    const batch = writeBatch(db);
    batch.update(doc(db, 'products', productId), {
      isActive: Boolean(nextActive),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  }, []);

  const deleteProduct = useCallback(async (productId) => {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'products', productId));
    batch.delete(doc(db, 'dealerPricing', productId));
    await batch.commit();
  }, []);

  const updateServiceRequest = useCallback(
    async (bookingId, updates) => {
      const target = serviceRequests.find((s) => s.bookingId === bookingId);
      const batch = writeBatch(db);
      batch.update(doc(db, 'serviceRequests', bookingId), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      let alertPayload = null;
      if (target?.userId && updates.status) {
        const title = `Service ${formatLabel(updates.status)}`;
        const body = `Your service request ${bookingId} status is now ${formatLabel(updates.status)}.`;
        batch.set(makeNotificationRef('SRV'), {
          userId: target.userId,
          type: 'service_update',
          bookingId,
          title,
          body,
          isRead: false,
          createdAt: serverTimestamp(),
        });
        alertPayload = {
          userId: target.userId,
          phone: target.phone || '',
          title,
          body,
          data: { bookingId },
        };
      }
      await batch.commit();
      if (alertPayload) {
        notifyUserExternal(alertPayload);
      }
    },
    [serviceRequests]
  );

  const metrics = useMemo(() => {
    const pendingOrders = orders.filter((o) =>
      ['placed', 'confirmed', 'processing'].includes(o.orderStatus)
    ).length;
    const completedOrders = orders.filter((o) => o.orderStatus === 'delivered').length;
    const revenue = orders
      .filter((o) => o.orderStatus !== 'cancelled')
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const pendingDealers = dealers.filter((d) => d.dealerStatus === 'pending').length;
    const pendingServices = serviceRequests.filter((s) =>
      ['open', 'assigned', 'in_progress'].includes(s.status)
    ).length;

    return {
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      revenue,
      totalCustomers: customers.length,
      totalDealers: dealers.length,
      pendingDealers,
      totalProducts: products.length,
      pendingServices,
    };
  }, [orders, dealers, customers, products, serviceRequests]);

  const value = useMemo(
    () => ({
      orders,
      dealers,
      customers,
      products,
      dealerPricing,
      serviceRequests,
      metrics,
      syncReady,
      syncError,
      lastUpdatedAt,
      newOrderIds,
      updateOrder,
      approveDealer,
      rejectDealer,
      saveProduct,
      toggleProductActive,
      deleteProduct,
      updateServiceRequest,
    }),
    [
      orders,
      dealers,
      customers,
      products,
      dealerPricing,
      serviceRequests,
      metrics,
      syncReady,
      syncError,
      lastUpdatedAt,
      newOrderIds,
      updateOrder,
      approveDealer,
      rejectDealer,
      saveProduct,
      toggleProductActive,
      deleteProduct,
      updateServiceRequest,
    ]
  );

  return (
    <AdminDataContext.Provider value={value}>{children}</AdminDataContext.Provider>
  );
}

export function useAdminData() {
  const ctx = useContext(AdminDataContext);
  if (!ctx) throw new Error('useAdminData must be used inside AdminDataProvider');
  return ctx;
}

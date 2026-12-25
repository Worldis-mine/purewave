import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { STORAGE_KEYS } from '../constants/app';
import { useAuth } from '../hooks/useAuth';
import { db, isFirebaseConfigured } from '../services/firebase';

export const DealerCartContext = createContext(null);

export const BULK_FREE_FREIGHT_THRESHOLD = 15000;
export const BULK_STANDARD_FREIGHT_FEE = 249;

export function calculateBulkTotals(items) {
  const safeItems = Array.isArray(items) ? items : [];
  const lineCount = safeItems.length;
  const totalUnits = safeItems.reduce(
    (sum, item) => sum + Math.max(0, Number(item.quantity || 0)),
    0
  );
  const subtotal = safeItems.reduce(
    (sum, item) =>
      sum + Math.max(0, Number(item.unitPrice || 0)) * Math.max(0, Number(item.quantity || 0)),
    0
  );
  const retailEquivalent = safeItems.reduce(
    (sum, item) =>
      sum +
      Math.max(0, Number(item.retailPrice || item.unitPrice || 0)) *
        Math.max(0, Number(item.quantity || 0)),
    0
  );
  const totalSavings = Math.max(0, retailEquivalent - subtotal);
  const freightFee =
    subtotal === 0 || subtotal >= BULK_FREE_FREIGHT_THRESHOLD
      ? 0
      : BULK_STANDARD_FREIGHT_FEE;
  const total = subtotal + freightFee;

  return {
    lineCount,
    totalUnits,
    subtotal,
    retailEquivalent,
    totalSavings,
    freightFee,
    total,
    amountForFreeFreight: Math.max(0, BULK_FREE_FREIGHT_THRESHOLD - subtotal),
  };
}

function getLocalKey(uid) {
  return `${STORAGE_KEYS.CART_DEALER}_${uid || 'guest'}`;
}

export function DealerCartProvider({ children }) {
  const { user, isApprovedDealer } = useAuth();
  const [items, setItems] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const syncedUidRef = useRef(null);

  useEffect(() => {
    let active = true;
    const uid = isApprovedDealer && user ? user.uid : null;

    async function loadCart() {
      setIsReady(false);
      if (!uid) {
        if (active) {
          setItems([]);
          syncedUidRef.current = null;
          setIsReady(true);
        }
        return;
      }

      try {
        const localRaw = await AsyncStorage.getItem(getLocalKey(uid));
        const localItems = localRaw ? JSON.parse(localRaw) : [];

        if (isFirebaseConfigured && db) {
          const snap = await getDoc(doc(db, 'carts', uid));
          if (snap.exists() && Array.isArray(snap.data()?.items)) {
            if (active) {
              setItems(snap.data().items);
              syncedUidRef.current = uid;
              await AsyncStorage.setItem(
                getLocalKey(uid),
                JSON.stringify(snap.data().items)
              );
              setIsReady(true);
              return;
            }
          }
        }

        if (active) {
          setItems(Array.isArray(localItems) ? localItems : []);
          syncedUidRef.current = uid;
        }
      } catch {
        if (active) {
          setItems([]);
        }
      } finally {
        if (active) {
          setIsReady(true);
        }
      }
    }

    loadCart();
    return () => {
      active = false;
    };
  }, [user, isApprovedDealer]);

  const persist = useCallback(
    async (nextItems) => {
      const uid = isApprovedDealer && user ? user.uid : null;
      if (!uid) {
        return;
      }
      try {
        await AsyncStorage.setItem(getLocalKey(uid), JSON.stringify(nextItems));
      } catch {
      }
      if (isFirebaseConfigured && db && syncedUidRef.current === uid) {
        try {
          await setDoc(
            doc(db, 'carts', uid),
            {
              userId: uid,
              pricingTier: 'wholesale',
              items: nextItems,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch {
        }
      }
    },
    [user, isApprovedDealer]
  );

  const addBulkItem = useCallback(
    (product, pricing, quantity) => {
      if (!isApprovedDealer) {
        return {
          ok: false,
          message: 'Only approved dealers can place wholesale bulk orders.',
        };
      }
      if (!product?.productId || !pricing?.isWholesale) {
        return {
          ok: false,
          message: 'Wholesale pricing is unavailable for this product.',
        };
      }

      const maxStock = Math.max(0, Number(product.stock || 0));
      const minBulkQty = Math.max(1, Number(pricing.minBulkQty || 1));
      const requested = Math.floor(Number(quantity));

      if (maxStock < minBulkQty) {
        return {
          ok: false,
          message: `Insufficient stock (${maxStock}) to meet MOQ of ${minBulkQty} units.`,
        };
      }
      if (!Number.isFinite(requested) || requested < minBulkQty) {
        return {
          ok: false,
          message: `Minimum order quantity for this item is ${minBulkQty} units.`,
        };
      }

      let outcome = { ok: true, message: 'Added to bulk cart.' };
      setItems((prev) => {
        const index = prev.findIndex((entry) => entry.productId === product.productId);
        let next;
        if (index >= 0) {
          const existing = prev[index];
          const desired = existing.quantity + requested;
          const clamped = Math.min(maxStock, desired);
          if (clamped === existing.quantity) {
            outcome = {
              ok: false,
              message: `Max available stock (${maxStock}) is already in your bulk cart.`,
            };
            return prev;
          }
          if (desired > maxStock) {
            outcome = {
              ok: true,
              message: `Adjusted to max available stock (${maxStock} units).`,
            };
          }
          next = [...prev];
          next[index] = {
            ...existing,
            quantity: clamped,
            unitPrice: Number(pricing.price),
            retailPrice: Number(pricing.retailPrice),
            minBulkQty,
            stock: maxStock,
          };
        } else {
          const clamped = Math.min(maxStock, requested);
          next = [
            ...prev,
            {
              productId: product.productId,
              sku: product.sku || '',
              name: product.name,
              category: product.category || '',
              imageUrl: product.imageUrl || '',
              unitPrice: Number(pricing.price),
              retailPrice: Number(pricing.retailPrice),
              minBulkQty,
              stock: maxStock,
              quantity: clamped,
            },
          ];
        }
        persist(next);
        return next;
      });
      return outcome;
    },
    [isApprovedDealer, persist]
  );

  const updateBulkQuantity = useCallback(
    (productId, nextQty) => {
      const parsed = Math.floor(Number(nextQty));
      if (!Number.isFinite(parsed)) {
        return { ok: false, message: 'Invalid quantity.' };
      }
      let outcome = { ok: true, message: '' };
      setItems((prev) => {
        const target = prev.find((item) => item.productId === productId);
        if (!target) {
          return prev;
        }
        const minQty = Math.max(1, Number(target.minBulkQty || 1));
        const maxStock = Math.max(minQty, Number(target.stock || parsed));

        if (parsed < minQty) {
          const filtered = prev.filter((item) => item.productId !== productId);
          outcome = {
            ok: true,
            message: `Removed (below MOQ of ${minQty} units).`,
          };
          persist(filtered);
          return filtered;
        }
        const next = prev.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(maxStock, parsed) }
            : item
        );
        persist(next);
        return next;
      });
      return outcome;
    },
    [persist]
  );

  const removeBulkItem = useCallback(
    (productId) => {
      setItems((prev) => {
        const next = prev.filter((item) => item.productId !== productId);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const clearBulkCart = useCallback(() => {
    setItems([]);
    persist([]);
  }, [persist]);

  const getBulkItemQuantity = useCallback(
    (productId) => items.find((item) => item.productId === productId)?.quantity || 0,
    [items]
  );

  const totals = useMemo(() => calculateBulkTotals(items), [items]);

  const value = useMemo(
    () => ({
      items,
      isReady,
      ...totals,
      addBulkItem,
      updateBulkQuantity,
      removeBulkItem,
      clearBulkCart,
      getBulkItemQuantity,
    }),
    [
      items,
      isReady,
      totals,
      addBulkItem,
      updateBulkQuantity,
      removeBulkItem,
      clearBulkCart,
      getBulkItemQuantity,
    ]
  );

  return (
    <DealerCartContext.Provider value={value}>
      {children}
    </DealerCartContext.Provider>
  );
}

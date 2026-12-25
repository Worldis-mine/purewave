import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { STORAGE_KEYS } from '../constants/app';
import { useAuth } from '../hooks/useAuth';
import { db, isFirebaseConfigured } from '../services/firebase';

export const CartContext = createContext(null);

export const FREE_DELIVERY_THRESHOLD = 2000;
export const STANDARD_DELIVERY_FEE = 99;

export function calculateCartTotals(items) {
  const safeItems = Array.isArray(items) ? items : [];
  const itemCount = safeItems.reduce(
    (sum, item) => sum + Math.max(0, Number(item.quantity || 0)),
    0
  );
  const subtotal = safeItems.reduce(
    (sum, item) =>
      sum + Math.max(0, Number(item.unitPrice || 0)) * Math.max(0, Number(item.quantity || 0)),
    0
  );
  const deliveryFee =
    subtotal === 0 || subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
  const total = subtotal + deliveryFee;

  return {
    itemCount,
    subtotal,
    deliveryFee,
    total,
    amountForFreeDelivery: Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal),
  };
}

function getLocalKey(uid) {
  return `${STORAGE_KEYS.CART_CUSTOMER}_${uid || 'guest'}`;
}

export function CartProvider({ children }) {
  const { user, isCustomer } = useAuth();
  const [items, setItems] = useState([]);
  const [isReady, setIsReady] = useState(false);
  const syncedUidRef = useRef(null);

  useEffect(() => {
    let active = true;
    const uid = isCustomer && user ? user.uid : null;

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
  }, [user, isCustomer]);

  const persist = useCallback(
    async (nextItems) => {
      const uid = isCustomer && user ? user.uid : null;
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
              items: nextItems,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch {
        }
      }
    },
    [user, isCustomer]
  );

  const addItem = useCallback(
    (product, quantity = 1) => {
      const qtyToAdd = Math.floor(Number(quantity));
      const maxStock = Math.max(0, Number(product?.stock || 0));
      if (!product?.productId || !Number.isFinite(qtyToAdd) || qtyToAdd <= 0 || maxStock <= 0) {
        return { ok: false, message: 'This product is currently out of stock.' };
      }

      let outcome = { ok: true, message: 'Added to cart.' };
      setItems((prev) => {
        const index = prev.findIndex((entry) => entry.productId === product.productId);
        let next;
        if (index >= 0) {
          const existing = prev[index];
          const desired = existing.quantity + qtyToAdd;
          const clamped = Math.min(maxStock, desired);
          if (clamped === existing.quantity) {
            outcome = {
              ok: false,
              message: `Only ${maxStock} unit(s) available in stock.`,
            };
            return prev;
          }
          if (desired > maxStock) {
            outcome = {
              ok: true,
              message: `Adjusted to max available stock (${maxStock}).`,
            };
          }
          next = [...prev];
          next[index] = {
            ...existing,
            quantity: clamped,
            unitPrice: Number(product.retailPrice || existing.unitPrice),
            stock: maxStock,
          };
        } else {
          const clamped = Math.min(maxStock, qtyToAdd);
          next = [
            ...prev,
            {
              productId: product.productId,
              sku: product.sku || '',
              name: product.name,
              category: product.category,
              imageUrl: product.imageUrl || '',
              unitPrice: Number(product.retailPrice || 0),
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
    [persist]
  );

  const updateQuantity = useCallback(
    (productId, nextQty) => {
      const parsed = Math.floor(Number(nextQty));
      if (!Number.isFinite(parsed)) {
        return;
      }
      setItems((prev) => {
        if (parsed <= 0) {
          const filtered = prev.filter((item) => item.productId !== productId);
          persist(filtered);
          return filtered;
        }
        const next = prev.map((item) => {
          if (item.productId !== productId) return item;
          const maxStock = Math.max(1, Number(item.stock || parsed));
          return { ...item, quantity: Math.min(maxStock, parsed) };
        });
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const removeItem = useCallback(
    (productId) => {
      setItems((prev) => {
        const next = prev.filter((item) => item.productId !== productId);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const clearCart = useCallback(() => {
    setItems([]);
    persist([]);
  }, [persist]);

  const getItemQuantity = useCallback(
    (productId) => items.find((item) => item.productId === productId)?.quantity || 0,
    [items]
  );

  const totals = useMemo(() => calculateCartTotals(items), [items]);

  const value = useMemo(
    () => ({
      items,
      isReady,
      ...totals,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      getItemQuantity,
    }),
    [items, isReady, totals, addItem, updateQuantity, removeItem, clearCart, getItemQuantity]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

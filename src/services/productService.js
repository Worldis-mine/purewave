import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';

import { db, isFirebaseConfigured } from './firebase';

function stripWholesaleFields(product) {
  if (!product) {
    return null;
  }
  const { wholesalePrice, ...publicFields } = product;
  return publicFields;
}

export function subscribeToProducts({ onNext, onError }) {
  if (!isFirebaseConfigured || !db) {
    onNext([]);
    return () => {};
  }

  const q = query(collection(db, 'products'), where('isActive', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((docSnap) => ({
          ...stripWholesaleFields(docSnap.data()),
          productId: docSnap.data().productId || docSnap.id,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      onNext(items);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
    }
  );
}

export function subscribeToDealerPricing({ onNext, onError }) {
  if (!isFirebaseConfigured || !db) {
    onNext({});
    return () => {};
  }

  return onSnapshot(
    collection(db, 'dealerPricing'),
    (snap) => {
      const map = {};
      snap.docs.forEach((docSnap) => {
        map[docSnap.id] = docSnap.data();
      });
      onNext(map);
    },
    (error) => {
      if (onError) {
        onError(error);
      }
    }
  );
}

export async function fetchProductById(productId) {
  if (!isFirebaseConfigured || !db || !productId) {
    return null;
  }
  const snap = await getDoc(doc(db, 'products', productId));
  if (!snap.exists()) {
    return null;
  }
  return {
    ...stripWholesaleFields(snap.data()),
    productId: snap.data().productId || snap.id,
  };
}

export async function fetchDealerPriceById(productId) {
  if (!isFirebaseConfigured || !db || !productId) {
    return null;
  }
  const snap = await getDoc(doc(db, 'dealerPricing', productId));
  return snap.exists() ? snap.data() : null;
}

export function getDisplayPricing(product, dealerPricingMap, isApprovedDealer) {
  const retailPrice = Number(product?.retailPrice || 0);
  const dealerEntry = isApprovedDealer ? dealerPricingMap?.[product?.productId] : null;
  const wholesalePrice = dealerEntry ? Number(dealerEntry.wholesalePrice || 0) : 0;
  const hasWholesale = isApprovedDealer && wholesalePrice > 0 && wholesalePrice < retailPrice;

  return {
    price: hasWholesale ? wholesalePrice : retailPrice,
    retailPrice,
    isWholesale: hasWholesale,
    minBulkQty: hasWholesale
      ? Number(dealerEntry.minBulkQty || product?.minBulkQty || 1)
      : 1,
    savingsPercent: hasWholesale
      ? Math.round(((retailPrice - wholesalePrice) / retailPrice) * 100)
      : 0,
  };
}

export function filterAndSortProducts(
  products,
  {
    category = 'all',
    searchQuery = '',
    sortBy = 'featured',
    inStockOnly = false,
    dealerPricingMap = {},
    isApprovedDealer = false,
  } = {}
) {
  const q = searchQuery.trim().toLowerCase();

  const filtered = (products || []).filter((item) => {
    if (category && category !== 'all' && item.category !== category) {
      return false;
    }
    if (inStockOnly && Number(item.stock || 0) <= 0) {
      return false;
    }
    if (!q) {
      return true;
    }
    const specText = Object.entries(item.specifications || {})
      .map(([k, v]) => `${k} ${v}`)
      .join(' ')
      .toLowerCase();
    const haystack = [item.name, item.description, item.sku, item.category, specText]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    const priceA = getDisplayPricing(a, dealerPricingMap, isApprovedDealer).price;
    const priceB = getDisplayPricing(b, dealerPricingMap, isApprovedDealer).price;
    switch (sortBy) {
      case 'price_asc':
        return priceA - priceB;
      case 'price_desc':
        return priceB - priceA;
      case 'popular':
        return Number(b.popular ? 1 : 0) - Number(a.popular ? 1 : 0)
          || Number(b.reviewCount || 0) - Number(a.reviewCount || 0);
      case 'name_asc':
        return a.name.localeCompare(b.name);
      case 'featured':
      default:
        return Number(b.featured ? 1 : 0) - Number(a.featured ? 1 : 0)
          || Number(b.rating || 0) - Number(a.rating || 0);
    }
  });

  return sorted;
}

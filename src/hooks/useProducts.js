import { useEffect, useMemo, useState } from 'react';

import { SEED_PRODUCTS } from '../data/seedCatalog';
import { isFirebaseConfigured } from '../services/firebase';
import {
  subscribeToDealerPricing,
  subscribeToProducts,
} from '../services/productService';
import { useAuth } from './useAuth';

function buildPreviewCatalog() {
  const publicItems = SEED_PRODUCTS.map(({ wholesalePrice, ...rest }) => rest);
  const pricingMap = {};
  SEED_PRODUCTS.forEach((item) => {
    pricingMap[item.productId] = {
      productId: item.productId,
      wholesalePrice: item.wholesalePrice,
      minBulkQty: item.minBulkQty,
    };
  });
  return { publicItems, pricingMap };
}

const PREVIEW_CATALOG = buildPreviewCatalog();

export function useProducts() {
  const { isApprovedDealer } = useAuth();
  const [liveProducts, setLiveProducts] = useState([]);
  const [liveDealerPricing, setLiveDealerPricing] = useState({});
  const [loading, setLoading] = useState(isFirebaseConfigured);
  const [error, setError] = useState('');
  const [hasLoadedFirestore, setHasLoadedFirestore] = useState(!isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      return undefined;
    }

    const unsub = subscribeToProducts({
      onNext: (items) => {
        setLiveProducts(items);
        setHasLoadedFirestore(true);
        setLoading(false);
        setError('');
      },
      onError: (err) => {
        setError(err?.message || 'Could not load products from Firestore.');
        setHasLoadedFirestore(true);
        setLoading(false);
      },
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !isApprovedDealer) {
      return undefined;
    }

    const unsub = subscribeToDealerPricing({
      onNext: (map) => setLiveDealerPricing(map),
      onError: () => setLiveDealerPricing({}),
    });

    return () => unsub();
  }, [isApprovedDealer]);

  const usePreview = !loading && hasLoadedFirestore && liveProducts.length === 0;

  const products = useMemo(
    () => (usePreview ? PREVIEW_CATALOG.publicItems : liveProducts),
    [usePreview, liveProducts]
  );

  const dealerPricingMap = useMemo(() => {
    if (!isApprovedDealer) {
      return {};
    }
    return usePreview ? PREVIEW_CATALOG.pricingMap : liveDealerPricing;
  }, [isApprovedDealer, usePreview, liveDealerPricing]);

  return {
    products,
    dealerPricingMap,
    loading,
    error,
    source: usePreview ? 'preview' : 'firestore',
    isApprovedDealer,
  };
}

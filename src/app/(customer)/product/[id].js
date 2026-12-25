import { Stack, useLocalSearchParams } from 'expo-router';

import { ProductDetailView } from '../../../components/product';

export default function CustomerProductDetailScreen() {
  const { id } = useLocalSearchParams();
  return (
    <>
      <Stack.Screen options={{ title: 'Product Details' }} />
      <ProductDetailView productId={String(id || '')} />
    </>
  );
}

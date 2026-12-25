import { Stack, useLocalSearchParams } from 'expo-router';

import { ProductDetailView } from '../../../components/product';

export default function DealerProductDetailScreen() {
  const { id } = useLocalSearchParams();
  return (
    <>
      <Stack.Screen options={{ title: 'Wholesale Details' }} />
      <ProductDetailView productId={String(id || '')} wholesaleMode />
    </>
  );
}

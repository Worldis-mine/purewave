import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PRODUCT_CATEGORIES } from '../../constants/app';
import { LOCAL_PRODUCT_IMAGES } from '../../constants/productImages';
import { useTheme } from '../../hooks/useTheme';

const CATEGORY_STUDIO = {
  'water-purifiers': { icon: 'water', bg: '#E6F4FE', tint: '#0284C7', ring: '#BAE6FD' },
  'water-dispensers': { icon: 'cube', bg: '#E0F7FA', tint: '#0891B2', ring: '#A5F3FC' },
  pumps: { icon: 'speedometer', bg: '#E8F2FF', tint: '#1D4ED8', ring: '#BFDBFE' },
  filters: { icon: 'funnel', bg: '#E6F7F5', tint: '#0D9488', ring: '#99F6E4' },
  'spare-parts': { icon: 'construct', bg: '#EEF2F7', tint: '#334155', ring: '#CBD5E1' },
};

export function resolveProductImageSource(product) {
  const url = typeof product?.imageUrl === 'string' ? product.imageUrl.trim() : '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return { uri: url };
  }
  const localId = url.startsWith('local:')
    ? url.slice('local:'.length)
    : product?.productId;
  if (localId && LOCAL_PRODUCT_IMAGES[localId]) {
    return LOCAL_PRODUCT_IMAGES[localId];
  }
  return null;
}

export function ProductImage({
  product,
  style,
  contentFit = 'contain',
  showBackground = true,
}) {
  const { theme } = useTheme();
  const [failed, setFailed] = useState(false);
  const source = resolveProductImageSource(product);

  if (!source || failed) {
    const studio =
      CATEGORY_STUDIO[product?.category] || CATEGORY_STUDIO['water-purifiers'];
    const categoryLabel =
      PRODUCT_CATEGORIES.find((c) => c.id === product?.category)?.label ||
      'Product';
    const firstSpec = Object.entries(product?.specifications || {})[0];

    return (
      <View
        style={[
          styles.studioCard,
          { backgroundColor: showBackground ? studio.bg : 'transparent' },
          style,
        ]}
      >
        <View
          style={[
            styles.studioRing,
            { backgroundColor: studio.ring },
          ]}
        >
          <Ionicons name={studio.icon} size={36} color={studio.tint} />
        </View>
        <Text
          style={[styles.studioCategory, { color: studio.tint }]}
          numberOfLines={1}
        >
          {categoryLabel.toUpperCase()}
        </Text>
        <Text
          style={[styles.studioMeta, { color: '#47627A' }]}
          numberOfLines={1}
        >
          {firstSpec ? `${firstSpec[1]}` : product?.sku || 'PureWave'}
        </Text>
        <Text style={[styles.studioHint, { color: theme.colors.textMuted }]}>
          Photo pending
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: showBackground ? '#F8FBFE' : 'transparent' },
        style,
      ]}
    >
      <Image
        source={source}
        style={styles.image}
        contentFit={contentFit}
        transition={180}
        cachePolicy="memory-disk"
        onError={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  studioCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  studioRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  studioCategory: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  studioMeta: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  studioHint: {
    fontSize: 9,
    fontWeight: '500',
    marginTop: 6,
  },
});

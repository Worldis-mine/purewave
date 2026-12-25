import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PRODUCT_CATEGORIES } from '../../constants/app';
import { useTheme } from '../../hooks/useTheme';
import { getDisplayPricing } from '../../services/productService';
import { formatCurrency } from '../../utils/formatters';
import { Badge } from '../common';
import { ProductImage } from './ProductImage';

export function ProductCard({
  product,
  dealerPricingMap,
  isApprovedDealer,
  onPress,
}) {
  const { theme } = useTheme();
  const pricing = getDisplayPricing(product, dealerPricingMap, isApprovedDealer);
  const inStock = Number(product?.stock || 0) > 0;
  const categoryLabel =
    PRODUCT_CATEGORIES.find((c) => c.id === product?.category)?.label ||
    product?.category;

  return (
    <Pressable
      onPress={() => onPress(product)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          opacity: pressed ? 0.92 : 1,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        !theme.isDark ? theme.shadows.card : null,
      ]}
    >
      <View style={styles.imageWrap}>
        <ProductImage product={product} style={styles.image} contentFit="cover" />
        {pricing.isWholesale ? (
          <View style={styles.topLeftBadge}>
            <Badge label={`${pricing.savingsPercent}% OFF`} tone="success" />
          </View>
        ) : product?.featured ? (
          <View style={styles.topLeftBadge}>
            <Badge label="Featured" tone="primary" />
          </View>
        ) : null}
        {product?.rating ? (
          <View style={styles.ratingPill}>
            <Ionicons name="star" size={11} color="#F59E0B" />
            <Text style={styles.ratingText}>{Number(product.rating).toFixed(1)}</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.body}>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted, fontSize: 10 },
          ]}
          numberOfLines={1}
        >
          {categoryLabel?.toUpperCase()}
        </Text>
        <Text
          style={[
            theme.typography.bodySmallMedium,
            { color: theme.colors.textPrimary, marginTop: 2, minHeight: 36 },
          ]}
          numberOfLines={2}
        >
          {product?.name}
        </Text>

        <View style={styles.priceBlock}>
          <Text
            style={[
              styles.price,
              {
                color: pricing.isWholesale
                  ? theme.colors.success
                  : theme.colors.primary,
              },
            ]}
          >
            {formatCurrency(pricing.price)}
          </Text>
          {pricing.isWholesale ? (
            <Text
              style={[
                styles.mrp,
                { color: theme.colors.textMuted },
              ]}
            >
              {formatCurrency(pricing.retailPrice)}
            </Text>
          ) : null}
        </View>

        <View style={styles.footerRow}>
          {pricing.isWholesale ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.accent, fontSize: 11, fontWeight: '700' },
              ]}
            >
              MOQ: {pricing.minBulkQty}
            </Text>
          ) : (
            <View style={styles.stockRow}>
              <View
                style={[
                  styles.stockDot,
                  {
                    backgroundColor: inStock
                      ? theme.colors.success
                      : theme.colors.danger,
                  },
                ]}
              />
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: inStock
                      ? theme.colors.textSecondary
                      : theme.colors.danger,
                    fontSize: 11,
                  },
                ]}
              >
                {inStock ? 'In Stock' : 'Out of Stock'}
              </Text>
            </View>
          )}
          <Ionicons
            name="chevron-forward"
            size={15}
            color={theme.colors.textMuted}
          />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderWidth: 1,
    overflow: 'hidden',
  },
  imageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#F8FBFE',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  topLeftBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  ratingPill: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(11, 31, 51, 0.78)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ratingText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    padding: 10,
  },
  priceBlock: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 6,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
  },
  mrp: {
    fontSize: 11,
    textDecorationLine: 'line-through',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stockDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});

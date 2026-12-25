import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PRODUCT_CATEGORIES } from '../../constants/app';
import { useCart } from '../../hooks/useCart';
import { useDealerCart } from '../../hooks/useDealerCart';
import { useProducts } from '../../hooks/useProducts';
import { useTheme } from '../../hooks/useTheme';
import { getDisplayPricing } from '../../services/productService';
import { formatCurrency } from '../../utils/formatters';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingView,
  ScreenContainer,
  SectionHeader,
} from '../common';
import { ImageLightbox } from './ImageLightbox';
import { ProductImage } from './ProductImage';

export function ProductDetailView({ productId, wholesaleMode = false }) {
  const { theme } = useTheme();
  const { products, dealerPricingMap, loading, isApprovedDealer } = useProducts();
  const { addItem, getItemQuantity } = useCart();
  const { addBulkItem, getBulkItemQuantity } = useDealerCart();

  const product = products.find((p) => p.productId === productId) || null;
  const effectiveWholesale = wholesaleMode && isApprovedDealer;
  const pricing = product
    ? getDisplayPricing(product, dealerPricingMap, effectiveWholesale)
    : null;

  const minQty = pricing?.minBulkQty || 1;
  const [quantity, setQuantity] = useState(minQty);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [cartFeedback, setCartFeedback] = useState({ type: '', text: '' });

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingView message="Loading product details..." fullScreen />
      </ScreenContainer>
    );
  }

  if (!product) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="alert-circle-outline"
          title="Product not found"
          description="This item may have been removed or is no longer available."
          actionTitle="Back to Catalog"
          onAction={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  const effectiveQty = Math.max(minQty, quantity);
  const maxStock = Math.max(0, Number(product.stock || 0));
  const inStock = maxStock > 0;
  const meetsMoqStock = !pricing.isWholesale || maxStock >= minQty;
  const subtotal = pricing.price * effectiveQty;
  const wholesaleSavings = pricing.isWholesale
    ? (pricing.retailPrice - pricing.price) * effectiveQty
    : 0;
  const inCartQty = pricing.isWholesale
    ? getBulkItemQuantity(product.productId)
    : getItemQuantity(product.productId);
  const categoryLabel =
    PRODUCT_CATEGORIES.find((c) => c.id === product.category)?.label ||
    product.category;
  const specsEntries = Object.entries(product.specifications || {});

  const handleDecrease = () => {
    setCartFeedback({ type: '', text: '' });
    setQuantity((prev) => Math.max(minQty, Math.max(minQty, prev) - 1));
  };

  const handleIncrease = () => {
    setCartFeedback({ type: '', text: '' });
    setQuantity((prev) => Math.min(maxStock || minQty, Math.max(minQty, prev) + 1));
  };

  const handleAddToCart = () => {
    const result = pricing.isWholesale
      ? addBulkItem(product, pricing, effectiveQty)
      : addItem(product, effectiveQty);
    setCartFeedback({
      type: result.ok ? 'success' : 'error',
      text: result.message,
    });
  };

  return (
    <>
      <ScreenContainer scroll edges={['left', 'right', 'bottom']}>
        <Pressable
          onPress={() => setLightboxOpen(true)}
          accessibilityRole="button"
          accessibilityLabel="Zoom product image"
          style={[
            styles.heroImageWrap,
            {
              borderColor: theme.colors.border,
              borderRadius: theme.radii.xl,
            },
          ]}
        >
          <ProductImage
            product={product}
            style={styles.heroImage}
            contentFit="contain"
          />
          <View style={styles.zoomHint}>
            <Ionicons name="expand-outline" size={14} color="#FFFFFF" />
            <Text style={styles.zoomHintText}>Tap to Zoom</Text>
          </View>
          {pricing.isWholesale ? (
            <View style={styles.topBadge}>
              <Badge label={`SAVE ${pricing.savingsPercent}%`} tone="success" />
            </View>
          ) : product.featured ? (
            <View style={styles.topBadge}>
              <Badge label="Featured" tone="primary" />
            </View>
          ) : null}
        </Pressable>

        <View style={styles.metaRow}>
          <Badge label={categoryLabel} tone="primary" />
          <Badge
            label={inStock ? `In Stock (${maxStock})` : 'Out of Stock'}
            tone={inStock ? 'success' : 'danger'}
          />
          {inCartQty > 0 ? (
            <Badge
              label={
                pricing.isWholesale
                  ? `Bulk Cart: ${inCartQty}`
                  : `In Cart: ${inCartQty}`
              }
              tone="accent"
              icon="cart"
            />
          ) : null}
          {product.sku ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textMuted, marginLeft: 'auto' },
              ]}
            >
              SKU: {product.sku}
            </Text>
          ) : null}
        </View>

        <Text
          style={[
            theme.typography.h1,
            { color: theme.colors.textPrimary, marginTop: 10 },
          ]}
        >
          {product.name}
        </Text>

        {product.rating ? (
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={15} color="#F59E0B" />
            <Text
              style={[
                theme.typography.bodySmallMedium,
                { color: theme.colors.textPrimary },
              ]}
            >
              {Number(product.rating).toFixed(1)}
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary },
              ]}
            >
              ({product.reviewCount || 0} ratings)
            </Text>
          </View>
        ) : null}

        <Card variant="tinted" style={styles.priceCard}>
          <View style={styles.priceLine}>
            <Text
              style={[
                styles.mainPrice,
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
                style={[styles.strikePrice, { color: theme.colors.textMuted }]}
              >
                Retail {formatCurrency(pricing.retailPrice)}
              </Text>
            ) : null}
          </View>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginTop: 4 },
            ]}
          >
            {pricing.isWholesale
              ? `Approved Dealer Wholesale Tier · Minimum order quantity: ${minQty} units`
              : 'Inclusive of standard GST · Free delivery on orders above ₹2,000'}
          </Text>
        </Card>

        <Text
          style={[
            theme.typography.body,
            { color: theme.colors.textSecondary, marginTop: 16 },
          ]}
        >
          {product.description}
        </Text>

        <SectionHeader
          title={pricing.isWholesale ? 'Bulk Quantity (MOQ)' : 'Select Quantity'}
          subtitle={
            pricing.isWholesale
              ? `MOQ: ${minQty} units · ${maxStock} in stock`
              : inStock
                ? `Up to ${maxStock} units available`
                : 'Currently unavailable'
          }
          style={styles.sectionTop}
        />
        <Card variant="outlined" style={styles.qtyCard}>
          <View style={styles.qtyRow}>
            <View style={styles.stepper}>
              <Pressable
                onPress={handleDecrease}
                disabled={effectiveQty <= minQty}
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: theme.colors.surfaceAlt,
                    borderColor: theme.colors.border,
                    opacity: effectiveQty <= minQty ? 0.4 : 1,
                  },
                ]}
              >
                <Ionicons name="remove" size={18} color={theme.colors.textPrimary} />
              </Pressable>
              <Text
                style={[
                  theme.typography.h3,
                  styles.qtyVal,
                  { color: theme.colors.textPrimary },
                ]}
              >
                {effectiveQty}
              </Text>
              <Pressable
                onPress={handleIncrease}
                disabled={!inStock || effectiveQty >= maxStock}
                style={[
                  styles.stepBtn,
                  {
                    backgroundColor: theme.colors.surfaceAlt,
                    borderColor: theme.colors.border,
                    opacity: !inStock || effectiveQty >= maxStock ? 0.4 : 1,
                  },
                ]}
              >
                <Ionicons name="add" size={18} color={theme.colors.textPrimary} />
              </Pressable>
            </View>
            <View style={styles.subtotalBox}>
              <Text
                style={[theme.typography.caption, { color: theme.colors.textMuted }]}
              >
                {pricing.isWholesale ? 'Wholesale Subtotal' : 'Estimated Total'}
              </Text>
              <Text
                style={[theme.typography.h2, { color: theme.colors.textPrimary }]}
              >
                {formatCurrency(subtotal)}
              </Text>
              {wholesaleSavings > 0 ? (
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.success, fontWeight: '700' },
                  ]}
                >
                  You save {formatCurrency(wholesaleSavings)}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.actionGroup}>
            <Button
              title={
                !inStock
                  ? 'Out of Stock'
                  : !meetsMoqStock
                    ? `Below MOQ Stock (${maxStock}/${minQty})`
                    : pricing.isWholesale
                      ? `Add ${effectiveQty} to Bulk Cart`
                      : 'Add to Cart'
              }
              disabled={!inStock || !meetsMoqStock}
              onPress={handleAddToCart}
              leftIcon="cart-outline"
              fullWidth
            />
            {inCartQty > 0 ? (
              <Button
                title={
                  pricing.isWholesale
                    ? `View Bulk Cart (${inCartQty} units)`
                    : `View Cart (${inCartQty} in cart)`
                }
                variant="secondary"
                rightIcon="arrow-forward"
                onPress={() =>
                  router.push(
                    pricing.isWholesale
                      ? '/(dealer)/(tabs)/bulk-cart'
                      : '/(customer)/(tabs)/cart'
                  )
                }
                fullWidth
              />
            ) : null}
            {cartFeedback.text ? (
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color:
                      cartFeedback.type === 'success'
                        ? theme.colors.success
                        : theme.colors.danger,
                    textAlign: 'center',
                  },
                ]}
              >
                {cartFeedback.text}
              </Text>
            ) : null}
          </View>
        </Card>

        {specsEntries.length > 0 ? (
          <>
            <SectionHeader title="Specifications" style={styles.sectionTop} />
            <Card padded={false} variant="elevated">
              {specsEntries.map(([key, value], index) => (
                <View
                  key={key}
                  style={[
                    styles.specRow,
                    index < specsEntries.length - 1
                      ? {
                          borderBottomWidth: 1,
                          borderBottomColor: theme.colors.border,
                        }
                      : null,
                  ]}
                >
                  <Text
                    style={[
                      theme.typography.bodySmall,
                      styles.specKey,
                      { color: theme.colors.textSecondary },
                    ]}
                  >
                    {key}
                  </Text>
                  <Text
                    style={[
                      theme.typography.bodySmallMedium,
                      styles.specVal,
                      { color: theme.colors.textPrimary },
                    ]}
                  >
                    {String(value)}
                  </Text>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </ScreenContainer>

      <ImageLightbox
        visible={lightboxOpen}
        product={product}
        onClose={() => setLightboxOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  heroImageWrap: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#F8FBFE',
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    marginTop: 8,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  topBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
  },
  zoomHint: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(11, 31, 51, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  zoomHintText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    flexWrap: 'wrap',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 8,
  },
  priceCard: {
    marginTop: 14,
    padding: 14,
  },
  priceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  mainPrice: {
    fontSize: 26,
    fontWeight: '800',
  },
  strikePrice: {
    fontSize: 14,
    textDecorationLine: 'line-through',
  },
  sectionTop: {
    marginTop: 22,
  },
  qtyCard: {
    padding: 14,
  },
  qtyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyVal: {
    minWidth: 28,
    textAlign: 'center',
  },
  subtotalBox: {
    alignItems: 'flex-end',
  },
  actionGroup: {
    marginTop: 14,
    gap: 10,
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
  },
  specKey: {
    flex: 1,
  },
  specVal: {
    flex: 1.2,
    textAlign: 'right',
  },
});

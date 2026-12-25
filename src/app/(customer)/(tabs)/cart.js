import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Button,
  Card,
  EmptyState,
  LoadingView,
  ScreenContainer,
  SectionHeader,
} from '../../../components/common';
import { ProductImage } from '../../../components/product';
import { FREE_DELIVERY_THRESHOLD } from '../../../context/CartContext';
import { useCart } from '../../../hooks/useCart';
import { useTheme } from '../../../hooks/useTheme';
import { formatCurrency } from '../../../utils/formatters';

export default function CustomerCartScreen() {
  const { theme } = useTheme();
  const {
    items,
    isReady,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    amountForFreeDelivery,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const handleClear = () => {
    Alert.alert('Clear Cart', 'Remove all items from your shopping cart?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearCart },
    ]);
  };

  if (!isReady) {
    return (
      <ScreenContainer>
        <LoadingView message="Loading your cart..." fullScreen />
      </ScreenContainer>
    );
  }

  if (items.length === 0) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="cart-outline"
          title="Your cart is empty"
          description="Explore PureWave water purifiers, dispensers, pumps, filters & spares to add items."
          actionTitle="Browse Catalog"
          onAction={() => router.push('/(customer)/(tabs)/catalog')}
        />
      </ScreenContainer>
    );
  }

  const progress = Math.min(1, subtotal / FREE_DELIVERY_THRESHOLD);

  return (
    <ScreenContainer scroll>
      <View style={styles.headerRow}>
        <View>
          <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>
            Shopping Cart
          </Text>
          <Text
            style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
          >
            {itemCount} item(s) ready for checkout
          </Text>
        </View>
        <Pressable onPress={handleClear} hitSlop={8}>
          <Text
            style={[
              theme.typography.bodySmallMedium,
              { color: theme.colors.danger },
            ]}
          >
            Clear
          </Text>
        </Pressable>
      </View>

      <Card variant="tinted" style={styles.deliveryCard}>
        <View style={styles.deliveryHeader}>
          <Ionicons
            name={amountForFreeDelivery === 0 ? 'checkmark-circle' : 'car-outline'}
            size={18}
            color={
              amountForFreeDelivery === 0
                ? theme.colors.success
                : theme.colors.primary
            }
          />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textPrimary, flex: 1 },
            ]}
          >
            {amountForFreeDelivery === 0
              ? 'You unlocked FREE delivery on this order!'
              : `Add ${formatCurrency(amountForFreeDelivery)} more for FREE delivery.`}
          </Text>
        </View>
        <View
          style={[
            styles.progressTrack,
            { backgroundColor: theme.colors.border },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                width: `${Math.round(progress * 100)}%`,
                backgroundColor:
                  amountForFreeDelivery === 0
                    ? theme.colors.success
                    : theme.colors.primary,
              },
            ]}
          />
        </View>
      </Card>

      <View style={styles.list}>
        {items.map((item) => {
          const lineTotal = Number(item.unitPrice || 0) * Number(item.quantity || 0);
          const maxStock = Math.max(1, Number(item.stock || item.quantity));
          return (
            <Card key={item.productId} variant="elevated" style={styles.itemCard}>
              <Pressable
                onPress={() => router.push(`/(customer)/product/${item.productId}`)}
                style={styles.thumbWrap}
              >
                <ProductImage product={item} style={styles.thumb} contentFit="cover" />
              </Pressable>

              <View style={styles.itemBody}>
                <View style={styles.titleLine}>
                  <Text
                    style={[
                      theme.typography.bodySmallMedium,
                      { color: theme.colors.textPrimary, flex: 1 },
                    ]}
                    numberOfLines={2}
                  >
                    {item.name}
                  </Text>
                  <Pressable
                    onPress={() => removeItem(item.productId)}
                    hitSlop={8}
                    accessibilityLabel={`Remove ${item.name}`}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={theme.colors.danger}
                    />
                  </Pressable>
                </View>

                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textMuted, marginTop: 2 },
                  ]}
                >
                  {formatCurrency(item.unitPrice)} each
                </Text>

                <View style={styles.itemFooter}>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => updateQuantity(item.productId, item.quantity - 1)}
                      style={[
                        styles.stepBtn,
                        {
                          backgroundColor: theme.colors.surfaceAlt,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.quantity === 1 ? 'trash-outline' : 'remove'}
                        size={15}
                        color={
                          item.quantity === 1
                            ? theme.colors.danger
                            : theme.colors.textPrimary
                        }
                      />
                    </Pressable>
                    <Text
                      style={[
                        theme.typography.bodySmallMedium,
                        styles.qtyText,
                        { color: theme.colors.textPrimary },
                      ]}
                    >
                      {item.quantity}
                    </Text>
                    <Pressable
                      onPress={() => updateQuantity(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= maxStock}
                      style={[
                        styles.stepBtn,
                        {
                          backgroundColor: theme.colors.surfaceAlt,
                          borderColor: theme.colors.border,
                          opacity: item.quantity >= maxStock ? 0.4 : 1,
                        },
                      ]}
                    >
                      <Ionicons
                        name="add"
                        size={15}
                        color={theme.colors.textPrimary}
                      />
                    </Pressable>
                  </View>

                  <Text
                    style={[
                      theme.typography.h3,
                      { color: theme.colors.primary },
                    ]}
                  >
                    {formatCurrency(lineTotal)}
                  </Text>
                </View>
              </View>
            </Card>
          );
        })}
      </View>

      <SectionHeader title="Order Summary" style={styles.sectionTop} />
      <Card variant="elevated" style={styles.summaryCard}>
        <SummaryRow label="Subtotal" value={formatCurrency(subtotal)} theme={theme} />
        <SummaryRow
          label="Delivery Fee"
          value={deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee)}
          valueColor={deliveryFee === 0 ? theme.colors.success : theme.colors.textPrimary}
          theme={theme}
        />
        <View
          style={[styles.divider, { backgroundColor: theme.colors.border }]}
        />
        <View style={styles.totalRow}>
          <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
            Total Payable
          </Text>
          <Text style={[theme.typography.h2, { color: theme.colors.primary }]}>
            {formatCurrency(total)}
          </Text>
        </View>

        <Button
          title="Proceed to Checkout"
          rightIcon="arrow-forward"
          onPress={() => router.push('/(customer)/checkout')}
          fullWidth
          style={styles.checkoutBtn}
        />
      </Card>
    </ScreenContainer>
  );
}

function SummaryRow({ label, value, valueColor, theme }) {
  return (
    <View style={styles.summaryRow}>
      <Text
        style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}
      >
        {label}
      </Text>
      <Text
        style={[
          theme.typography.bodySmallMedium,
          { color: valueColor || theme.colors.textPrimary },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  deliveryCard: {
    padding: 12,
    marginBottom: 14,
  },
  deliveryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  list: {
    gap: 10,
  },
  itemCard: {
    flexDirection: 'row',
    padding: 10,
    gap: 12,
  },
  thumbWrap: {
    width: 82,
    height: 82,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#F8FBFE',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  itemBody: {
    flex: 1,
    justifyContent: 'space-between',
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  itemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    minWidth: 22,
    textAlign: 'center',
  },
  sectionTop: {
    marginTop: 20,
  },
  summaryCard: {
    padding: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checkoutBtn: {
    marginTop: 14,
  },
});

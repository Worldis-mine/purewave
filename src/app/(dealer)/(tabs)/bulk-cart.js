import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingView,
  ScreenContainer,
  SectionHeader,
} from '../../../components/common';
import { ProductImage } from '../../../components/product';
import { BULK_FREE_FREIGHT_THRESHOLD } from '../../../context/DealerCartContext';
import { useDealerCart } from '../../../hooks/useDealerCart';
import { useTheme } from '../../../hooks/useTheme';
import { formatCurrency } from '../../../utils/formatters';

export default function DealerBulkCartScreen() {
  const { theme } = useTheme();
  const {
    items,
    isReady,
    lineCount,
    totalUnits,
    subtotal,
    retailEquivalent,
    totalSavings,
    freightFee,
    total,
    amountForFreeFreight,
    updateBulkQuantity,
    removeBulkItem,
    clearBulkCart,
  } = useDealerCart();

  const handleClear = () => {
    Alert.alert('Clear Bulk Cart', 'Remove all wholesale items from your bulk cart?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearBulkCart },
    ]);
  };

  if (!isReady) {
    return (
      <ScreenContainer>
        <LoadingView message="Loading bulk cart..." fullScreen />
      </ScreenContainer>
    );
  }

  if (items.length === 0) {
    return (
      <ScreenContainer>
        <EmptyState
          icon="cube-outline"
          title="Your bulk cart is empty"
          description="Add wholesale items meeting their MOQ from the Wholesale Catalog to place a partner order."
          actionTitle="Browse Wholesale Catalog"
          onAction={() => router.push('/(dealer)/(tabs)/catalog')}
        />
      </ScreenContainer>
    );
  }

  const progress = Math.min(1, subtotal / BULK_FREE_FREIGHT_THRESHOLD);

  return (
    <ScreenContainer scroll>
      <View style={styles.headerRow}>
        <View>
          <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>
            Bulk Order Cart
          </Text>
          <Text
            style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
          >
            {lineCount} SKU(s) · {totalUnits} total units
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

      <Card variant="tinted" style={styles.freightCard}>
        <View style={styles.freightHeader}>
          <Ionicons
            name={amountForFreeFreight === 0 ? 'checkmark-circle' : 'bus-outline'}
            size={18}
            color={
              amountForFreeFreight === 0
                ? theme.colors.success
                : theme.colors.accent
            }
          />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textPrimary, flex: 1 },
            ]}
          >
            {amountForFreeFreight === 0
              ? 'FREE bulk freight shipping unlocked!'
              : `Add ${formatCurrency(amountForFreeFreight)} more for FREE bulk freight.`}
          </Text>
        </View>
        <View style={[styles.track, { backgroundColor: theme.colors.border }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${Math.round(progress * 100)}%`,
                backgroundColor:
                  amountForFreeFreight === 0
                    ? theme.colors.success
                    : theme.colors.accent,
              },
            ]}
          />
        </View>
      </Card>

      <View style={styles.list}>
        {items.map((item) => {
          const minQty = Math.max(1, Number(item.minBulkQty || 1));
          const maxStock = Math.max(minQty, Number(item.stock || item.quantity));
          const lineTotal = Number(item.unitPrice || 0) * Number(item.quantity || 0);
          return (
            <Card key={item.productId} variant="elevated" style={styles.itemCard}>
              <Pressable
                onPress={() => router.push(`/(dealer)/product/${item.productId}`)}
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
                  <Pressable onPress={() => removeBulkItem(item.productId)} hitSlop={8}>
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={theme.colors.danger}
                    />
                  </Pressable>
                </View>

                <View style={styles.priceLine}>
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.success, fontWeight: '700' },
                    ]}
                  >
                    {formatCurrency(item.unitPrice)}/u
                  </Text>
                  <Text
                    style={[styles.mrp, { color: theme.colors.textMuted }]}
                  >
                    {formatCurrency(item.retailPrice)}
                  </Text>
                  <Badge label={`MOQ ${minQty}`} tone="accent" />
                </View>

                <View style={styles.itemFooter}>
                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() =>
                        updateBulkQuantity(item.productId, item.quantity - 1)
                      }
                      style={[
                        styles.stepBtn,
                        {
                          backgroundColor: theme.colors.surfaceAlt,
                          borderColor: theme.colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.quantity <= minQty ? 'trash-outline' : 'remove'}
                        size={15}
                        color={
                          item.quantity <= minQty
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
                      onPress={() =>
                        updateBulkQuantity(item.productId, item.quantity + 1)
                      }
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
                      <Ionicons name="add" size={15} color={theme.colors.textPrimary} />
                    </Pressable>
                  </View>

                  <Text
                    style={[theme.typography.h3, { color: theme.colors.primary }]}
                  >
                    {formatCurrency(lineTotal)}
                  </Text>
                </View>
              </View>
            </Card>
          );
        })}
      </View>

      <SectionHeader title="Wholesale Summary" style={styles.sectionTop} />
      <Card variant="elevated" style={styles.summaryCard}>
        <SummaryRow
          label="Retail MRP Equivalent"
          value={formatCurrency(retailEquivalent)}
          theme={theme}
        />
        <SummaryRow
          label="Dealer Savings"
          value={`-${formatCurrency(totalSavings)}`}
          valueColor={theme.colors.success}
          theme={theme}
        />
        <SummaryRow
          label="Wholesale Subtotal"
          value={formatCurrency(subtotal)}
          theme={theme}
        />
        <SummaryRow
          label="Bulk Freight Fee"
          value={freightFee === 0 ? 'FREE' : formatCurrency(freightFee)}
          valueColor={freightFee === 0 ? theme.colors.success : theme.colors.textPrimary}
          theme={theme}
        />
        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
        <View style={styles.totalRow}>
          <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
            Total Payable
          </Text>
          <Text style={[theme.typography.h2, { color: theme.colors.primary }]}>
            {formatCurrency(total)}
          </Text>
        </View>

        <Button
          title="Proceed to Bulk Checkout"
          rightIcon="arrow-forward"
          onPress={() => router.push('/(dealer)/checkout')}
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
  freightCard: {
    padding: 12,
    marginBottom: 14,
  },
  freightHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  track: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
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
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  priceLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 5,
    flexWrap: 'wrap',
  },
  mrp: {
    fontSize: 11,
    textDecorationLine: 'line-through',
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
    minWidth: 26,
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

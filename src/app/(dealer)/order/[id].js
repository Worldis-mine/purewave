import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Card,
  EmptyState,
  LoadingView,
  ScreenContainer,
  SectionHeader,
} from '../../../components/common';
import { ProductImage } from '../../../components/product';
import { ORDER_STATUS } from '../../../constants/app';
import { useTheme } from '../../../hooks/useTheme';
import {
  formatStatusLabel,
  getOrderStatusTone,
  getPaymentStatusTone,
  subscribeToOrderById,
} from '../../../services/orderService';
import { formatCurrency, formatDate } from '../../../utils/formatters';

const TIMELINE_STEPS = [
  ORDER_STATUS.PLACED,
  ORDER_STATUS.CONFIRMED,
  ORDER_STATUS.PROCESSING,
  ORDER_STATUS.SHIPPED,
  ORDER_STATUS.DELIVERED,
];

export default function DealerOrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const { theme } = useTheme();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const orderId = String(id || '');
  useEffect(() => {
    if (!orderId) {
      return undefined;
    }
    const unsub = subscribeToOrderById(orderId, {
      onNext: (data) => {
        setOrder(data);
        setLoading(false);
      },
      onError: () => setLoading(false),
    });
    return () => unsub();
  }, [orderId]);

  if (orderId && loading) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <LoadingView message="Loading bulk order..." fullScreen />
      </ScreenContainer>
    );
  }

  if (!order) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <EmptyState
          icon="alert-circle-outline"
          title="Order not found"
          description="We could not locate this bulk order ID."
          actionTitle="Back to Orders"
          onAction={() => router.replace('/(dealer)/(tabs)/orders')}
        />
      </ScreenContainer>
    );
  }

  const currentStepIndex = TIMELINE_STEPS.indexOf(order.orderStatus);
  const isCancelled = order.orderStatus === ORDER_STATUS.CANCELLED;

  return (
    <ScreenContainer scroll edges={['left', 'right', 'bottom']}>
      <Card variant="elevated" style={styles.card}>
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          Bulk Order ID
        </Text>
        <Text style={[theme.typography.h2, { color: theme.colors.primary, marginTop: 2 }]}>
          {order.orderId}
        </Text>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary, marginTop: 4 },
          ]}
        >
          {order.businessName || 'Dealer Partner'} · {formatDate(order.createdAt)}
          {order.poNumber ? ` · PO: ${order.poNumber}` : ''}
        </Text>
        <View style={styles.badges}>
          <Badge
            label={formatStatusLabel(order.orderStatus)}
            tone={getOrderStatusTone(order.orderStatus)}
          />
          <Badge
            label={`Payment: ${formatStatusLabel(order.paymentStatus)}`}
            tone={getPaymentStatusTone(order.paymentStatus)}
          />
          <Badge label="Wholesale" tone="accent" />
        </View>
      </Card>

      {!isCancelled ? (
        <>
          <SectionHeader title="Dispatch Timeline" style={styles.sectionTop} />
          <Card variant="elevated" style={styles.card}>
            {TIMELINE_STEPS.map((step, index) => {
              const reached = currentStepIndex >= index;
              const isLast = index === TIMELINE_STEPS.length - 1;
              return (
                <View key={step} style={styles.stepRow}>
                  <View style={styles.stepTrack}>
                    <View
                      style={[
                        styles.stepDot,
                        {
                          backgroundColor: reached
                            ? theme.colors.success
                            : theme.colors.border,
                        },
                      ]}
                    >
                      {reached ? (
                        <Ionicons name="checkmark" size={12} color="#FFFFFF" />
                      ) : null}
                    </View>
                    {!isLast ? (
                      <View
                        style={[
                          styles.stepLine,
                          {
                            backgroundColor:
                              currentStepIndex > index
                                ? theme.colors.success
                                : theme.colors.border,
                          },
                        ]}
                      />
                    ) : null}
                  </View>
                  <Text
                    style={[
                      theme.typography.bodySmallMedium,
                      {
                        color: reached
                          ? theme.colors.textPrimary
                          : theme.colors.textMuted,
                        paddingBottom: isLast ? 0 : 18,
                      },
                    ]}
                  >
                    {formatStatusLabel(step)}
                  </Text>
                </View>
              );
            })}
          </Card>
        </>
      ) : null}

      <SectionHeader
        title={`Wholesale Items (${order.itemCount || 0} units)`}
        style={styles.sectionTop}
      />
      <Card padded={false} variant="elevated" style={styles.card}>
        {(order.items || []).map((item, idx) => (
          <View
            key={item.productId || idx}
            style={[
              styles.itemRow,
              idx < (order.items?.length || 0) - 1
                ? {
                    borderBottomWidth: 1,
                    borderBottomColor: theme.colors.border,
                  }
                : null,
            ]}
          >
            <View style={styles.itemThumb}>
              <ProductImage product={item} style={styles.thumbImg} contentFit="cover" />
            </View>
            <View style={styles.itemInfo}>
              <Text
                style={[
                  theme.typography.bodySmallMedium,
                  { color: theme.colors.textPrimary },
                ]}
                numberOfLines={2}
              >
                {item.name}
              </Text>
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary, marginTop: 2 },
                ]}
              >
                {item.quantity} × {formatCurrency(item.unitPrice)} (MOQ {item.minBulkQty || 1})
              </Text>
            </View>
            <Text
              style={[
                theme.typography.bodySmallMedium,
                { color: theme.colors.textPrimary },
              ]}
            >
              {formatCurrency(item.lineTotal || item.unitPrice * item.quantity)}
            </Text>
          </View>
        ))}
      </Card>

      <SectionHeader title="Dispatch Address" style={styles.sectionTop} />
      <Card variant="elevated" style={styles.card}>
        <Text
          style={[theme.typography.bodySmallMedium, { color: theme.colors.textPrimary }]}
        >
          {order.address?.fullName}
        </Text>
        <Text
          style={[
            theme.typography.bodySmall,
            { color: theme.colors.textSecondary, marginTop: 3 },
          ]}
        >
          {order.address?.line1}
        </Text>
        <Text
          style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}
        >
          {order.address?.city}, {order.address?.state} - {order.address?.pincode}
        </Text>
        {order.gstNumber ? (
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textMuted, marginTop: 4 },
            ]}
          >
            GSTIN: {order.gstNumber}
          </Text>
        ) : null}
      </Card>

      <SectionHeader title="Invoice Breakdown" style={styles.sectionTop} />
      <Card variant="elevated" style={styles.card}>
        <PriceRow
          label="Wholesale Subtotal"
          value={formatCurrency(order.subtotal)}
          theme={theme}
        />
        {order.totalSavings > 0 ? (
          <PriceRow
            label="Partner Savings vs MRP"
            value={`-${formatCurrency(order.totalSavings)}`}
            valueColor={theme.colors.success}
            theme={theme}
          />
        ) : null}
        <PriceRow
          label="Bulk Freight"
          value={order.deliveryFee === 0 ? 'FREE' : formatCurrency(order.deliveryFee)}
          theme={theme}
        />
        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
        <PriceRow
          label="Grand Total"
          value={formatCurrency(order.total)}
          bold
          theme={theme}
        />
      </Card>
    </ScreenContainer>
  );
}

function PriceRow({ label, value, valueColor, bold = false, theme }) {
  return (
    <View style={styles.priceRow}>
      <Text
        style={[
          bold ? theme.typography.h3 : theme.typography.bodySmall,
          { color: bold ? theme.colors.textPrimary : theme.colors.textSecondary },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          bold ? theme.typography.h2 : theme.typography.bodySmallMedium,
          {
            color:
              valueColor || (bold ? theme.colors.primary : theme.colors.textPrimary),
          },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: 8,
  },
  sectionTop: {
    marginTop: 18,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    flexWrap: 'wrap',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  stepTrack: {
    alignItems: 'center',
    width: 20,
  },
  stepDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLine: {
    width: 2,
    height: 24,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  itemThumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: '#F8FBFE',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  itemInfo: {
    flex: 1,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
});

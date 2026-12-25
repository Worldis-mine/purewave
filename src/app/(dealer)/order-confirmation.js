import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  LoadingView,
  ScreenContainer,
} from '../../components/common';
import { useTheme } from '../../hooks/useTheme';
import {
  formatStatusLabel,
  getPaymentStatusTone,
  subscribeToOrderById,
} from '../../services/orderService';
import { formatCurrency } from '../../utils/formatters';

export default function DealerOrderConfirmationScreen() {
  const { orderId } = useLocalSearchParams();
  const { theme } = useTheme();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  const resolvedOrderId = String(orderId || '');
  useEffect(() => {
    if (!resolvedOrderId) {
      return undefined;
    }
    const unsub = subscribeToOrderById(resolvedOrderId, {
      onNext: (data) => {
        setOrder(data);
        setLoading(false);
      },
      onError: () => setLoading(false),
    });
    return () => unsub();
  }, [resolvedOrderId]);

  if (resolvedOrderId && loading) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <LoadingView message="Confirming bulk order..." fullScreen />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer scroll edges={['left', 'right', 'bottom']}>
      <Card variant="elevated" style={styles.heroCard}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: theme.colors.successSoft,
              borderRadius: theme.radii.pill,
            },
          ]}
        >
          <Ionicons name="checkmark-circle" size={48} color={theme.colors.success} />
        </View>
        <Text
          style={[
            theme.typography.h1,
            styles.center,
            { color: theme.colors.textPrimary },
          ]}
        >
          Bulk Order Submitted!
        </Text>
        <Text
          style={[
            theme.typography.bodySmall,
            styles.center,
            { color: theme.colors.textSecondary, marginTop: 6 },
          ]}
        >
          Your wholesale purchase order is live in Firestore for Admin dispatch.
        </Text>

        <View
          style={[
            styles.idBox,
            {
              backgroundColor: theme.colors.surfaceAlt,
              borderRadius: theme.radii.md,
            },
          ]}
        >
          <Text
            style={[theme.typography.caption, { color: theme.colors.textMuted }]}
          >
            Bulk Order ID
          </Text>
          <Text
            style={[
              theme.typography.h2,
              { color: theme.colors.primary, marginTop: 2 },
            ]}
          >
            {order?.orderId || String(orderId || '—')}
          </Text>
        </View>

        {order ? (
          <View style={styles.summary}>
            <Row label="Business" value={order.businessName || '—'} theme={theme} />
            <Row label="Total Units" value={`${order.itemCount || 0} units`} theme={theme} />
            <Row label="Wholesale Total" value={formatCurrency(order.total)} theme={theme} />
            {order.totalSavings > 0 ? (
              <Row
                label="Total Savings"
                value={formatCurrency(order.totalSavings)}
                theme={theme}
              />
            ) : null}
            <View style={styles.badgeLine}>
              <Badge
                label={`Order: ${formatStatusLabel(order.orderStatus)}`}
                tone="primary"
              />
              <Badge
                label={`Payment: ${formatStatusLabel(order.paymentStatus)}`}
                tone={getPaymentStatusTone(order.paymentStatus)}
              />
            </View>
          </View>
        ) : null}
      </Card>

      <View style={styles.actions}>
        {order?.orderId ? (
          <Button
            title="View Bulk Order Details"
            onPress={() => router.replace(`/(dealer)/order/${order.orderId}`)}
            leftIcon="receipt-outline"
            fullWidth
          />
        ) : null}
        <Button
          title="Back to Wholesale Catalog"
          variant="outline"
          onPress={() => router.replace('/(dealer)/(tabs)/catalog')}
          fullWidth
        />
      </View>
    </ScreenContainer>
  );
}

function Row({ label, value, theme }) {
  return (
    <View style={styles.row}>
      <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
        {label}
      </Text>
      <Text style={[theme.typography.bodySmallMedium, { color: theme.colors.textPrimary }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    marginTop: 12,
  },
  iconCircle: {
    width: 84,
    height: 84,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  center: {
    textAlign: 'center',
  },
  idBox: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 18,
  },
  summary: {
    width: '100%',
    marginTop: 16,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeLine: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
    flexWrap: 'wrap',
  },
  actions: {
    marginTop: 20,
    gap: 10,
  },
});

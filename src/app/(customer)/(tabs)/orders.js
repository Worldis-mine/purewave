import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Card,
  EmptyState,
  LoadingView,
  ScreenContainer,
} from '../../../components/common';
import { useAuth } from '../../../hooks/useAuth';
import { useTheme } from '../../../hooks/useTheme';
import {
  formatStatusLabel,
  getOrderStatusTone,
  getPaymentStatusTone,
  subscribeToUserOrders,
} from '../../../services/orderService';
import { formatCurrency, formatDate } from '../../../utils/formatters';

export default function CustomerOrdersScreen() {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.uid) {
      return undefined;
    }

    const unsub = subscribeToUserOrders(user.uid, {
      onNext: (nextOrders) => {
        setOrders(nextOrders);
        setError('');
        setLoading(false);
      },
      onError: (err) => {
        setError(err?.message || 'Unable to load orders.');
        setLoading(false);
      },
    });
    return () => unsub();
  }, [user?.uid]);

  const effectiveOrders = user?.uid ? orders : [];
  const effectiveLoading = Boolean(user?.uid) && loading;

  if (effectiveLoading) {
    return (
      <ScreenContainer>
        <LoadingView message="Loading your orders..." fullScreen />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer padded={false}>
      <FlatList
        data={effectiveOrders}
        keyExtractor={(item) => item.orderId}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>
              My Orders
            </Text>
            <Text
              style={[
                theme.typography.bodySmall,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
            >
              Real-time status updates from PureWave
            </Text>
            {error ? (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.danger, marginTop: 8 },
                ]}
              >
                {error}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon="receipt-outline"
            title="No orders yet"
            description="When you place an order, it will appear here with live tracking updates."
            actionTitle="Start Shopping"
            onAction={() => router.push('/(customer)/(tabs)/catalog')}
          />
        }
        renderItem={({ item }) => (
          <Card
            variant="elevated"
            style={styles.card}
            onPress={() => router.push(`/(customer)/order/${item.orderId}`)}
          >
            <View style={styles.topRow}>
              <View style={styles.idBlock}>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textMuted },
                  ]}
                >
                  Order ID
                </Text>
                <Text
                  style={[
                    theme.typography.bodySmallMedium,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {item.orderId}
                </Text>
              </View>
              <Badge
                label={formatStatusLabel(item.orderStatus)}
                tone={getOrderStatusTone(item.orderStatus)}
              />
            </View>

            <View
              style={[styles.divider, { backgroundColor: theme.colors.border }]}
            />

            <View style={styles.metaRow}>
              <View>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary },
                  ]}
                >
                  {formatDate(item.createdAt)} · {item.itemCount || item.items?.length || 0} item(s)
                </Text>
                <View style={styles.paymentRow}>
                  <Badge
                    label={`Payment: ${formatStatusLabel(item.paymentStatus)}`}
                    tone={getPaymentStatusTone(item.paymentStatus)}
                  />
                </View>
              </View>
              <View style={styles.amountCol}>
                <Text
                  style={[theme.typography.h3, { color: theme.colors.primary }]}
                >
                  {formatCurrency(item.total)}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={theme.colors.textMuted}
                />
              </View>
            </View>
          </Card>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
  },
  header: {
    marginBottom: 16,
  },
  card: {
    marginBottom: 12,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  idBlock: {
    flex: 1,
  },
  divider: {
    height: 1,
    marginVertical: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  paymentRow: {
    marginTop: 6,
  },
  amountCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});

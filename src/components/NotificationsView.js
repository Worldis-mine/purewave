import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import {
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToUserNotifications,
} from '../services/notificationService';
import { formatDate } from '../utils/formatters';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingView,
  ScreenContainer,
} from './common';

function getIconForType(type) {
  switch (type) {
    case 'dealer_approval':
      return 'briefcase-outline';
    case 'service_update':
      return 'construct-outline';
    case 'payment_status':
      return 'card-outline';
    default:
      return 'receipt-outline';
  }
}

export function NotificationsView({ orderDetailBasePath = '/(customer)/order' }) {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    if (!user?.uid) {
      return undefined;
    }
    const unsub = subscribeToUserNotifications(user.uid, {
      onNext: (next) => {
        setItems(next);
        setLoading(false);
      },
      onError: () => setLoading(false),
    });
    return () => unsub();
  }, [user?.uid]);

  const effectiveItems = user?.uid ? items : [];
  const effectiveLoading = Boolean(user?.uid) && loading;
  const unreadCount = effectiveItems.filter((n) => !n.isRead).length;

  const handleOpen = async (item) => {
    if (!item.isRead && item.id) {
      markNotificationRead(item.id).catch(() => {});
    }
    if (item.orderId) {
      router.push(`${orderDetailBasePath}/${item.orderId}`);
    }
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      await markAllNotificationsRead(effectiveItems);
    } finally {
      setMarkingAll(false);
    }
  };

  if (effectiveLoading) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <LoadingView message="Loading alerts..." fullScreen />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer padded={false} edges={['left', 'right', 'bottom']}>
      <FlatList
        data={effectiveItems}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          effectiveItems.length > 0 ? (
            <View style={styles.headerRow}>
              <Badge
                label={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
                tone={unreadCount > 0 ? 'primary' : 'success'}
              />
              {unreadCount > 0 ? (
                <Button
                  title="Mark all read"
                  variant="ghost"
                  size="sm"
                  loading={markingAll}
                  onPress={handleMarkAll}
                />
              ) : null}
            </View>
          ) : null
        }
        ListEmptyComponent={
          <EmptyState
            icon="notifications-outline"
            title="No notifications yet"
            description="Order status changes, dealer approvals, and service updates from Admin appear here live."
          />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => handleOpen(item)} style={styles.press}>
            <Card
              variant={item.isRead ? 'outlined' : 'elevated'}
              style={[
                styles.card,
                !item.isRead
                  ? {
                      borderColor: theme.colors.primary,
                      backgroundColor: theme.isDark
                        ? theme.colors.surfaceElevated
                        : '#F0F9FF',
                    }
                  : null,
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: item.isRead
                      ? theme.colors.surfaceAlt
                      : theme.colors.primarySoft,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <Ionicons
                  name={getIconForType(item.type)}
                  size={20}
                  color={item.isRead ? theme.colors.textMuted : theme.colors.primary}
                />
              </View>
              <View style={styles.copy}>
                <View style={styles.titleRow}>
                  <Text
                    style={[
                      theme.typography.bodySmallMedium,
                      { color: theme.colors.textPrimary, flex: 1 },
                    ]}
                  >
                    {item.title || 'Update'}
                  </Text>
                  {!item.isRead ? (
                    <View
                      style={[
                        styles.unreadDot,
                        { backgroundColor: theme.colors.accent },
                      ]}
                    />
                  ) : null}
                </View>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 3 },
                  ]}
                >
                  {item.body}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textMuted, marginTop: 5, fontSize: 11 },
                  ]}
                >
                  {formatDate(item.createdAt)}
                </Text>
              </View>
            </Card>
          </Pressable>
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  press: {
    marginBottom: 10,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 13,
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});

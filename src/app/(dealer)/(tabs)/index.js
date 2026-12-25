import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  BrandLogo,
  Button,
  Card,
  ScreenContainer,
  SectionHeader,
  ThemeToggle,
} from '../../../components/common';
import { ProductCard } from '../../../components/product';
import { ORDER_STATUS } from '../../../constants/app';
import { useAuth } from '../../../hooks/useAuth';
import { useDealerCart } from '../../../hooks/useDealerCart';
import { useProducts } from '../../../hooks/useProducts';
import { useTheme } from '../../../hooks/useTheme';
import { useUnreadNotifications } from '../../../hooks/useUnreadNotifications';
import { subscribeToUserOrders } from '../../../services/orderService';
import { getDisplayPricing } from '../../../services/productService';
import { formatCurrency } from '../../../utils/formatters';

export default function DealerHomeScreen() {
  const { theme } = useTheme();
  const { user, profile, dealerProfile } = useAuth();
  const { lineCount, totalUnits } = useDealerCart();
  const { products, dealerPricingMap } = useProducts();
  const unreadCount = useUnreadNotifications();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = subscribeToUserOrders(user.uid, {
      onNext: setOrders,
      onError: () => setOrders([]),
    });
    return () => unsub();
  }, [user?.uid]);

  const stats = useMemo(() => {
    const activeCount = orders.filter(
      (o) => o.orderStatus !== ORDER_STATUS.DELIVERED && o.orderStatus !== ORDER_STATUS.CANCELLED
    ).length;
    const totalSpend = orders
      .filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED)
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const orderedUnits = orders
      .filter((o) => o.orderStatus !== ORDER_STATUS.CANCELLED)
      .reduce((sum, o) => sum + Number(o.itemCount || 0), 0);
    return { totalOrders: orders.length, activeCount, totalSpend, orderedUnits };
  }, [orders]);

  const topDeals = useMemo(() => {
    return [...products]
      .sort((a, b) => {
        const sA = getDisplayPricing(a, dealerPricingMap, true).savingsPercent;
        const sB = getDisplayPricing(b, dealerPricingMap, true).savingsPercent;
        return sB - sA;
      })
      .slice(0, 6);
  }, [products, dealerPricingMap]);

  const businessName =
    dealerProfile?.businessName || profile?.businessName || 'Partner';

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <BrandLogo size="sm" />
        <View style={styles.headerRight}>
          <Pressable
            onPress={() => router.push('/(dealer)/notifications')}
            style={[
              styles.bellBtn,
              {
                backgroundColor: theme.colors.surfaceAlt,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons
              name="notifications-outline"
              size={20}
              color={theme.colors.accent}
            />
            {unreadCount > 0 ? (
              <View style={[styles.bellBadge, { backgroundColor: theme.colors.danger }]}>
                <Text style={styles.bellBadgeText}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <ThemeToggle compact />
        </View>
      </View>

      <Card
        variant="tinted"
        style={[
          styles.heroCard,
          {
            backgroundColor: '#0E4F61',
            borderRadius: theme.radii.xl,
          },
        ]}
      >
        <Badge
          label="APPROVED DEALER · WHOLESALE"
          tone="success"
          icon="shield-checkmark"
          style={styles.heroBadge}
        />
        <Text style={[theme.typography.hero, styles.heroTitle]}>
          {businessName}
        </Text>
        <Text style={[theme.typography.bodySmall, styles.heroSubtitle]}>
          Exclusive partner pricing unlocked across {products.length} products.
          Free freight shipping on bulk orders above ₹15,000.
        </Text>
        <View style={styles.heroActions}>
          <Button
            title="Wholesale Catalog"
            variant="secondary"
            size="sm"
            rightIcon="arrow-forward"
            onPress={() => router.push('/(dealer)/(tabs)/catalog')}
          />
          <Button
            title={lineCount > 0 ? `Bulk Cart (${totalUnits}u)` : 'Bulk Cart'}
            variant="outline"
            size="sm"
            onPress={() => router.push('/(dealer)/(tabs)/bulk-cart')}
            style={styles.heroOutline}
          />
        </View>
      </Card>

      <SectionHeader title="Partner Overview" />
      <View style={styles.statsGrid}>
        <StatTile
          label="Total Orders"
          value={String(stats.totalOrders)}
          icon="receipt-outline"
          tone={theme.colors.primary}
          theme={theme}
        />
        <StatTile
          label="Active Orders"
          value={String(stats.activeCount)}
          icon="time-outline"
          tone={theme.colors.warning}
          theme={theme}
        />
        <StatTile
          label="Units Ordered"
          value={String(stats.orderedUnits)}
          icon="cube-outline"
          tone={theme.colors.accent}
          theme={theme}
        />
        <StatTile
          label="Wholesale Spend"
          value={formatCurrency(stats.totalSpend)}
          icon="wallet-outline"
          tone={theme.colors.success}
          theme={theme}
        />
      </View>

      <SectionHeader
        title="Highest Wholesale Margins"
        subtitle="Sorted by discount off retail MRP"
        actionLabel="See all"
        onAction={() => router.push('/(dealer)/(tabs)/catalog')}
        style={styles.sectionTop}
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.dealsRow}
      >
        {topDeals.map((item) => (
          <View key={item.productId} style={styles.dealCardWrap}>
            <ProductCard
              product={item}
              dealerPricingMap={dealerPricingMap}
              isApprovedDealer
              onPress={(p) => router.push(`/(dealer)/product/${p.productId}`)}
            />
          </View>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

function StatTile({ label, value, icon, tone, theme }) {
  return (
    <Card variant="elevated" style={styles.statTile}>
      <Ionicons name={icon} size={19} color={tone} />
      <Text
        style={[
          theme.typography.h2,
          { color: theme.colors.textPrimary, marginTop: 6 },
        ]}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Text
        style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
      >
        {label}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bellBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  heroCard: {
    padding: 20,
    marginBottom: 20,
  },
  heroBadge: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  heroTitle: {
    color: '#FFFFFF',
    marginTop: 12,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    marginTop: 8,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    flexWrap: 'wrap',
  },
  heroOutline: {
    borderColor: 'rgba(255,255,255,0.45)',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statTile: {
    width: '47%',
    flexGrow: 1,
    padding: 14,
  },
  sectionTop: {
    marginTop: 22,
  },
  dealsRow: {
    gap: 12,
    paddingBottom: 6,
  },
  dealCardWrap: {
    width: 176,
  },
});

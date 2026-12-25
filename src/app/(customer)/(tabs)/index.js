import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Badge,
  BrandLogo,
  Button,
  Card,
  LoadingView,
  ScreenContainer,
  SectionHeader,
  ThemeToggle,
} from '../../../components/common';
import { ProductCard } from '../../../components/product';
import { PRODUCT_CATEGORIES } from '../../../constants/app';
import { useAuth } from '../../../hooks/useAuth';
import { useCart } from '../../../hooks/useCart';
import { useProducts } from '../../../hooks/useProducts';
import { useTheme } from '../../../hooks/useTheme';
import { useUnreadNotifications } from '../../../hooks/useUnreadNotifications';

export default function CustomerHomeScreen() {
  const { theme } = useTheme();
  const { profile } = useAuth();
  const { itemCount } = useCart();
  const unreadCount = useUnreadNotifications();
  const { products, dealerPricingMap, loading } = useProducts();
  const [searchText, setSearchText] = useState('');

  const firstName = (profile?.name || 'Customer').split(' ')[0];

  const featuredProducts = useMemo(
    () => products.filter((p) => p.featured).slice(0, 6),
    [products]
  );

  const popularProducts = useMemo(
    () =>
      products
        .filter((p) => p.popular && !p.featured)
        .slice(0, 4),
    [products]
  );

  const handleSearchSubmit = () => {
    router.push({
      pathname: '/(customer)/(tabs)/catalog',
      params: { q: searchText.trim(), category: 'all' },
    });
  };

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <BrandLogo size="sm" />
        <View style={styles.headerRight}>
          <Pressable
            onPress={() => router.push('/(customer)/notifications')}
            style={[
              styles.cartIconBtn,
              {
                backgroundColor: theme.colors.surfaceAlt,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons
              name="notifications-outline"
              size={20}
              color={theme.colors.primary}
            />
            {unreadCount > 0 ? (
              <View
                style={[styles.dotBadge, { backgroundColor: theme.colors.danger }]}
              >
                <Text style={[styles.dotBadgeText, { color: '#FFFFFF' }]}>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <Pressable
            onPress={() => router.push('/(customer)/(tabs)/cart')}
            style={[
              styles.cartIconBtn,
              {
                backgroundColor: theme.colors.surfaceAlt,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons name="cart-outline" size={20} color={theme.colors.primary} />
            {itemCount > 0 ? (
              <View
                style={[styles.dotBadge, { backgroundColor: theme.colors.accent }]}
              >
                <Text style={styles.dotBadgeText}>
                  {itemCount > 9 ? '9+' : itemCount}
                </Text>
              </View>
            ) : null}
          </Pressable>
          <ThemeToggle compact />
        </View>
      </View>

      <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
        Welcome back, {firstName}
      </Text>
      <Text
        style={[
          theme.typography.h1,
          { color: theme.colors.textPrimary, marginTop: 2 },
        ]}
      >
        Pure water for every home
      </Text>

      <View
        style={[
          styles.searchBar,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        <Ionicons name="search-outline" size={19} color={theme.colors.textMuted} />
        <TextInput
          value={searchText}
          onChangeText={setSearchText}
          placeholder="Search purifiers, filters, pumps..."
          placeholderTextColor={theme.colors.textMuted}
          returnKeyType="search"
          onSubmitEditing={handleSearchSubmit}
          style={[
            styles.searchInput,
            theme.typography.body,
            { color: theme.colors.textPrimary },
          ]}
        />
        {searchText ? (
          <Pressable onPress={handleSearchSubmit} hitSlop={8}>
            <Ionicons name="arrow-forward-circle" size={22} color={theme.colors.primary} />
          </Pressable>
        ) : null}
      </View>

      <Card
        variant="tinted"
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.colors.primaryDark,
            borderRadius: theme.radii.xl,
          },
        ]}
      >
        <Badge
          label="FREE DELIVERY ABOVE ₹2,000"
          tone="accent"
          icon="flash"
          style={styles.heroBadge}
        />
        <Text style={[theme.typography.h1, styles.heroTitle]}>
          Upgrade to RO + UV + Active Copper
        </Text>
        <Text style={[theme.typography.bodySmall, styles.heroSubtitle]}>
          Browse {products.length} genuine PureWave purifiers, dispensers, pumps,
          filters &amp; spares with doorstep support.
        </Text>
        <View style={styles.heroActions}>
          <Button
            title="Shop All Products"
            variant="secondary"
            size="sm"
            rightIcon="arrow-forward"
            onPress={() =>
              router.push({
                pathname: '/(customer)/(tabs)/catalog',
                params: { category: 'all', q: '' },
              })
            }
          />
          <Button
            title="My Orders"
            variant="outline"
            size="sm"
            onPress={() => router.push('/(customer)/(tabs)/orders')}
            style={styles.heroOutline}
          />
        </View>
      </Card>

      <SectionHeader
        title="Shop by Category"
        actionLabel="See all"
        onAction={() =>
          router.push({
            pathname: '/(customer)/(tabs)/catalog',
            params: { category: 'all', q: '' },
          })
        }
      />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoryScroll}
      >
        {PRODUCT_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
          <Pressable
            key={cat.id}
            onPress={() =>
              router.push({
                pathname: '/(customer)/(tabs)/catalog',
                params: { category: cat.id, q: '' },
              })
            }
            style={[
              styles.catPillCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.lg,
              },
            ]}
          >
            <View
              style={[
                styles.catIconBox,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderRadius: theme.radii.md,
                },
              ]}
            >
              <Ionicons name={cat.icon} size={22} color={theme.colors.primary} />
            </View>
            <Text
              style={[
                theme.typography.caption,
                styles.catLabel,
                { color: theme.colors.textPrimary },
              ]}
              numberOfLines={2}
            >
              {cat.label}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {loading ? (
        <LoadingView message="Loading products..." />
      ) : (
        <>
          <SectionHeader
            title="Featured Systems"
            subtitle="Top-rated PureWave picks"
            actionLabel="View catalog"
            onAction={() => router.push('/(customer)/(tabs)/catalog')}
            style={styles.sectionTop}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.featuredRow}
          >
            {featuredProducts.map((item) => (
              <View key={item.productId} style={styles.featuredItem}>
                <ProductCard
                  product={item}
                  dealerPricingMap={dealerPricingMap}
                  isApprovedDealer={false}
                  onPress={(p) => router.push(`/(customer)/product/${p.productId}`)}
                />
              </View>
            ))}
          </ScrollView>

          <SectionHeader
            title="Popular Essentials"
            subtitle="Fast-moving spares, pumps & filters"
            style={styles.sectionTop}
          />
          <View style={styles.popularGrid}>
            {popularProducts.map((item) => (
              <View key={item.productId} style={styles.popularItem}>
                <ProductCard
                  product={item}
                  dealerPricingMap={dealerPricingMap}
                  isApprovedDealer={false}
                  onPress={(p) => router.push(`/(customer)/product/${p.productId}`)}
                />
              </View>
            ))}
          </View>
        </>
      )}

      <Card variant="outlined" style={styles.promoStrip}>
        <View style={styles.promoRow}>
          <View
            style={[
              styles.promoIcon,
              {
                backgroundColor: theme.colors.successSoft,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            <Ionicons name="construct-outline" size={22} color={theme.colors.success} />
          </View>
          <View style={styles.promoCopy}>
            <Text
              style={[
                theme.typography.bodySmallMedium,
                { color: theme.colors.textPrimary },
              ]}
            >
              Need Purifier Service or Installation?
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
            >
              Book filter change, repair, TDS check or AMC synced live to Admin.
            </Text>
          </View>
          <Button
            title="Book"
            size="sm"
            variant="secondary"
            onPress={() => router.push('/(customer)/service-booking')}
          />
        </View>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cartIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dotBadge: {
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
  dotBadgeText: {
    color: '#041421',
    fontSize: 10,
    fontWeight: '800',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 12,
    height: 46,
    marginTop: 14,
    marginBottom: 16,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 6,
  },
  heroCard: {
    padding: 20,
    marginBottom: 22,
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
  categoryScroll: {
    gap: 10,
    paddingBottom: 6,
  },
  catPillCard: {
    width: 96,
    padding: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  catIconBox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  catLabel: {
    textAlign: 'center',
    fontWeight: '600',
  },
  sectionTop: {
    marginTop: 22,
  },
  featuredRow: {
    gap: 12,
    paddingBottom: 4,
  },
  featuredItem: {
    width: 172,
  },
  popularGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  popularItem: {
    width: '48%',
    flexGrow: 1,
  },
  promoStrip: {
    marginTop: 22,
    padding: 14,
  },
  promoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promoIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoCopy: {
    flex: 1,
  },
});

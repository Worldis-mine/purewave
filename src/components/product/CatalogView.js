import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { useProducts } from '../../hooks/useProducts';
import { useTheme } from '../../hooks/useTheme';
import { filterAndSortProducts } from '../../services/productService';
import {
  Badge,
  BrandLogo,
  EmptyState,
  LoadingView,
  ScreenContainer,
  ThemeToggle,
} from '../common';
import { CategoryChips } from './CategoryChips';
import { ProductCard } from './ProductCard';

const SORT_OPTIONS = [
  { id: 'featured', label: 'Featured' },
  { id: 'popular', label: 'Popular' },
  { id: 'price_asc', label: 'Price: Low' },
  { id: 'price_desc', label: 'Price: High' },
  { id: 'name_asc', label: 'Name A–Z' },
];

export function CatalogView({ wholesaleMode = false, detailBasePath = '/(customer)/product' }) {
  const { theme } = useTheme();
  const params = useLocalSearchParams();
  const { products, dealerPricingMap, loading, error, source, isApprovedDealer } =
    useProducts();

  const paramCategory = typeof params.category === 'string' ? params.category : '';
  const paramQuery = typeof params.q === 'string' ? params.q : '';

  const [category, setCategory] = useState(paramCategory || 'all');
  const [searchQuery, setSearchQuery] = useState(paramQuery);
  const [prevParamCategory, setPrevParamCategory] = useState(paramCategory);
  const [prevParamQuery, setPrevParamQuery] = useState(paramQuery);
  const [sortBy, setSortBy] = useState('featured');
  const [inStockOnly, setInStockOnly] = useState(false);

  if (paramCategory !== prevParamCategory) {
    setPrevParamCategory(paramCategory);
    if (paramCategory) {
      setCategory(paramCategory);
    }
  }

  if (paramQuery !== prevParamQuery) {
    setPrevParamQuery(paramQuery);
    setSearchQuery(paramQuery);
  }

  const effectiveWholesale = wholesaleMode && isApprovedDealer;

  const filtered = useMemo(
    () =>
      filterAndSortProducts(products, {
        category,
        searchQuery,
        sortBy,
        inStockOnly,
        dealerPricingMap,
        isApprovedDealer: effectiveWholesale,
      }),
    [products, category, searchQuery, sortBy, inStockOnly, dealerPricingMap, effectiveWholesale]
  );

  const clearFilters = () => {
    setCategory('all');
    setSearchQuery('');
    setSortBy('featured');
    setInStockOnly(false);
  };

  const renderHeader = () => (
    <View style={styles.headerBlock}>
      <View style={styles.topRow}>
        <BrandLogo size="sm" />
        <View style={styles.topRight}>
          {effectiveWholesale ? (
            <Badge label="Wholesale" tone="accent" icon="briefcase" />
          ) : null}
          <ThemeToggle compact />
        </View>
      </View>

      <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>
        {effectiveWholesale ? 'Wholesale Catalog' : 'Explore Products'}
      </Text>
      <Text
        style={[
          theme.typography.bodySmall,
          { color: theme.colors.textSecondary, marginTop: 2 },
        ]}
      >
        {effectiveWholesale
          ? `${filtered.length} products with partner MOQ pricing`
          : `${filtered.length} water purifiers, dispensers, pumps, filters & spares`}
      </Text>

      {source === 'preview' ? (
        <View
          style={[
            styles.noticeBanner,
            {
              backgroundColor: theme.colors.infoSoft,
              borderColor: theme.colors.info,
              borderRadius: theme.radii.md,
            },
          ]}
        >
          <Ionicons name="information-circle" size={18} color={theme.colors.info} />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textPrimary, flex: 1 },
            ]}
          >
            Previewing bundled 52-product catalog until Firestore is seeded (run
            node firebase/seed/seedProducts.mjs).
          </Text>
        </View>
      ) : null}

      {error ? (
        <View
          style={[
            styles.noticeBanner,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
              borderRadius: theme.radii.md,
            },
          ]}
        >
          <Ionicons name="alert-circle" size={18} color={theme.colors.danger} />
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.danger, flex: 1 },
            ]}
          >
            {error}
          </Text>
        </View>
      ) : null}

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
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search RO purifier, pump, filter, TDS..."
          placeholderTextColor={theme.colors.textMuted}
          style={[
            styles.searchInput,
            theme.typography.body,
            { color: theme.colors.textPrimary },
          ]}
          returnKeyType="search"
          autoCorrect={false}
        />
        {searchQuery ? (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <Ionicons name="close-circle" size={19} color={theme.colors.textMuted} />
          </Pressable>
        ) : null}
      </View>

      <CategoryChips selectedCategory={category} onSelect={setCategory} />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.sortRow}
      >
        <Pressable
          onPress={() => setInStockOnly((prev) => !prev)}
          style={[
            styles.filterPill,
            {
              backgroundColor: inStockOnly
                ? theme.colors.successSoft
                : theme.colors.surfaceAlt,
              borderColor: inStockOnly
                ? theme.colors.success
                : theme.colors.border,
              borderRadius: theme.radii.pill,
            },
          ]}
        >
          <Ionicons
            name={inStockOnly ? 'checkmark-circle' : 'ellipse-outline'}
            size={14}
            color={inStockOnly ? theme.colors.success : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.filterLabel,
              {
                color: inStockOnly
                  ? theme.colors.success
                  : theme.colors.textSecondary,
              },
            ]}
          >
            In Stock
          </Text>
        </Pressable>

        {SORT_OPTIONS.map((option) => {
          const active = sortBy === option.id;
          return (
            <Pressable
              key={option.id}
              onPress={() => setSortBy(option.id)}
              style={[
                styles.filterPill,
                {
                  backgroundColor: active
                    ? theme.colors.primarySoft
                    : theme.colors.surfaceAlt,
                  borderColor: active
                    ? theme.colors.primary
                    : theme.colors.border,
                  borderRadius: theme.radii.pill,
                },
              ]}
            >
              <Text
                style={[
                  styles.filterLabel,
                  {
                    color: active
                      ? theme.colors.primary
                      : theme.colors.textSecondary,
                  },
                ]}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  if (loading) {
    return (
      <ScreenContainer>
        <LoadingView message="Loading PureWave catalog..." fullScreen />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer padded={false}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.productId}
        numColumns={2}
        columnWrapperStyle={styles.columnWrap}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No matching products"
            description="Try a different keyword, category, or reset your active filters."
            actionTitle="Clear Filters"
            onAction={clearFilters}
          />
        }
        renderItem={({ item }) => (
          <View style={styles.gridItem}>
            <ProductCard
              product={item}
              dealerPricingMap={dealerPricingMap}
              isApprovedDealer={effectiveWholesale}
              onPress={(selected) =>
                router.push(`${detailBasePath}/${selected.productId}`)
              }
            />
          </View>
        )}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 28,
  },
  headerBlock: {
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    padding: 10,
    marginTop: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    paddingHorizontal: 12,
    height: 46,
    marginTop: 14,
    marginBottom: 10,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 6,
  },
  sortRow: {
    paddingTop: 8,
    paddingBottom: 4,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
  },
  filterLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  columnWrap: {
    gap: 10,
    marginBottom: 10,
  },
  gridItem: {
    flex: 1,
  },
});

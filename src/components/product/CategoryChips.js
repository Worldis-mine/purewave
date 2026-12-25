import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { PRODUCT_CATEGORIES } from '../../constants/app';
import { useTheme } from '../../hooks/useTheme';

export function CategoryChips({ selectedCategory, onSelect }) {
  const { theme } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {PRODUCT_CATEGORIES.map((category) => {
        const active = selectedCategory === category.id;
        return (
          <Pressable
            key={category.id}
            onPress={() => onSelect(category.id)}
            style={[
              styles.chip,
              {
                backgroundColor: active
                  ? theme.colors.primary
                  : theme.colors.surface,
                borderColor: active
                  ? theme.colors.primary
                  : theme.colors.border,
                borderRadius: theme.radii.pill,
              },
            ]}
          >
            <Ionicons
              name={category.icon}
              size={14}
              color={active ? theme.colors.onPrimary : theme.colors.textSecondary}
              style={styles.icon}
            />
            <Text
              style={[
                styles.label,
                {
                  color: active
                    ? theme.colors.onPrimary
                    : theme.colors.textPrimary,
                },
              ]}
            >
              {category.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingVertical: 4,
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
  icon: {
    marginRight: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
});

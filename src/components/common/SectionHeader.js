import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';

export function SectionHeader({ title, subtitle, actionLabel, onAction, style }) {
  const { theme } = useTheme();

  return (
    <View style={[styles.row, style]}>
      <View style={styles.textWrap}>
        <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text
            style={[
              theme.typography.bodySmall,
              { color: theme.colors.textSecondary, marginTop: 2 },
            ]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text
            style={[
              theme.typography.bodySmallMedium,
              { color: theme.colors.primary },
            ]}
          >
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  textWrap: {
    flex: 1,
    paddingRight: 12,
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';
import { Button } from './Button';

export function EmptyState({
  icon = 'water-outline',
  title,
  description,
  actionTitle,
  onAction,
  style,
}) {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: theme.colors.primarySoft,
            borderRadius: theme.radii.pill,
          },
        ]}
      >
        <Ionicons name={icon} size={32} color={theme.colors.primary} />
      </View>
      <Text
        style={[
          theme.typography.h3,
          styles.centerText,
          { color: theme.colors.textPrimary, marginTop: 14 },
        ]}
      >
        {title}
      </Text>
      {description ? (
        <Text
          style={[
            theme.typography.bodySmall,
            styles.centerText,
            { color: theme.colors.textSecondary, marginTop: 6 },
          ]}
        >
          {description}
        </Text>
      ) : null}
      {actionTitle && onAction ? (
        <Button
          title={actionTitle}
          onPress={onAction}
          size="sm"
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
  },
  iconCircle: {
    width: 68,
    height: 68,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  button: {
    marginTop: 16,
  },
});

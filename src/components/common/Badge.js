import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';

export function Badge({ label, tone = 'primary', icon, style }) {
  const { theme } = useTheme();

  const palette = {
    primary: { bg: theme.colors.primarySoft, text: theme.colors.primary },
    accent: { bg: theme.colors.accentSoft, text: theme.colors.accent },
    success: { bg: theme.colors.successSoft, text: theme.colors.success },
    warning: { bg: theme.colors.warningSoft, text: theme.colors.warning },
    danger: { bg: theme.colors.dangerSoft, text: theme.colors.danger },
    neutral: { bg: theme.colors.surfaceAlt, text: theme.colors.textSecondary },
  };

  const colors = palette[tone] || palette.primary;

  return (
    <View
      style={[
        styles.pill,
        {
          backgroundColor: colors.bg,
          borderRadius: theme.radii.pill,
        },
        style,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={12}
          color={colors.text}
          style={styles.icon}
        />
      ) : null}
      <Text
        style={[
          styles.label,
          { color: colors.text },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  icon: {
    marginRight: 4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});

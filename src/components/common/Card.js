import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';

export function Card({
  children,
  variant = 'elevated',
  padded = true,
  onPress,
  style,
}) {
  const { theme } = useTheme();

  const backgroundColor =
    variant === 'tinted' ? theme.colors.surfaceAlt : theme.colors.surface;
  const borderWidth = variant === 'outlined' || variant === 'elevated' ? 1 : 0;
  const borderColor = theme.colors.border;
  const shadowStyle =
    variant === 'elevated' && !theme.isDark ? theme.shadows.card : null;

  const containerStyle = [
    styles.base,
    {
      backgroundColor,
      borderColor,
      borderWidth,
      borderRadius: theme.radii.lg,
      padding: padded ? theme.spacing.lg : 0,
    },
    shadowStyle,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          ...containerStyle,
          pressed ? styles.pressed : null,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.9,
  },
});

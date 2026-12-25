import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  style,
}) {
  const { theme } = useTheme();
  const isDisabled = disabled || loading;

  const variantStyles = {
    primary: {
      bg: theme.colors.primary,
      border: 'transparent',
      text: theme.colors.onPrimary,
      shadow: theme.shadows.button,
    },
    secondary: {
      bg: theme.colors.primarySoft,
      border: 'transparent',
      text: theme.colors.primary,
      shadow: null,
    },
    outline: {
      bg: 'transparent',
      border: theme.colors.borderStrong,
      text: theme.colors.textPrimary,
      shadow: null,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: theme.colors.primary,
      shadow: null,
    },
    danger: {
      bg: theme.colors.danger,
      border: 'transparent',
      text: '#FFFFFF',
      shadow: null,
    },
  };

  const sizeStyles = {
    sm: { height: 38, paddingHorizontal: 14, fontSize: 13, iconSize: 16 },
    md: { height: 48, paddingHorizontal: 18, fontSize: 15, iconSize: 18 },
    lg: { height: 54, paddingHorizontal: 22, fontSize: 16, iconSize: 20 },
  };

  const v = variantStyles[variant] || variantStyles.primary;
  const s = sizeStyles[size] || sizeStyles.md;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          height: s.height,
          paddingHorizontal: s.paddingHorizontal,
          borderRadius: theme.radii.md,
          backgroundColor: v.bg,
          borderColor: v.border,
          borderWidth: variant === 'outline' ? 1.5 : 0,
          opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1,
          transform: [{ scale: pressed && !isDisabled ? 0.985 : 1 }],
        },
        !isDisabled && v.shadow ? v.shadow : null,
        fullWidth ? styles.fullWidth : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.text} />
      ) : (
        <View style={styles.content}>
          {leftIcon ? (
            <Ionicons
              name={leftIcon}
              size={s.iconSize}
              color={v.text}
              style={styles.leftIcon}
            />
          ) : null}
          <Text
            style={[
              styles.label,
              { fontSize: s.fontSize, color: v.text },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {rightIcon ? (
            <Ionicons
              name={rightIcon}
              size={s.iconSize}
              color={v.text}
              style={styles.rightIcon}
            />
          ) : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftIcon: {
    marginRight: 8,
  },
  rightIcon: {
    marginLeft: 8,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.1,
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { THEME_MODES } from '../../constants/app';
import { useTheme } from '../../hooks/useTheme';

const MODE_OPTIONS = [
  { mode: THEME_MODES.LIGHT, label: 'Light', icon: 'sunny-outline' },
  { mode: THEME_MODES.DARK, label: 'Dark', icon: 'moon-outline' },
  { mode: THEME_MODES.SYSTEM, label: 'System', icon: 'phone-portrait-outline' },
];

export function ThemeToggle({ compact = false }) {
  const { theme, themeMode, isDark, setThemeMode, toggleTheme } = useTheme();

  if (compact) {
    return (
      <Pressable
        onPress={toggleTheme}
        accessibilityRole="button"
        accessibilityLabel="Toggle dark mode"
        style={({ pressed }) => [
          styles.compactBtn,
          {
            backgroundColor: theme.colors.surfaceAlt,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.pill,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Ionicons
          name={isDark ? 'sunny' : 'moon'}
          size={18}
          color={theme.colors.primary}
        />
      </Pressable>
    );
  }

  return (
    <View
      style={[
        styles.segmented,
        {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.md,
        },
      ]}
    >
      {MODE_OPTIONS.map((option) => {
        const selected = themeMode === option.mode;
        return (
          <Pressable
            key={option.mode}
            onPress={() => setThemeMode(option.mode)}
            style={[
              styles.option,
              {
                borderRadius: theme.radii.sm,
                backgroundColor: selected ? theme.colors.surface : 'transparent',
              },
              selected && !theme.isDark ? theme.shadows.card : null,
            ]}
          >
            <Ionicons
              name={option.icon}
              size={15}
              color={selected ? theme.colors.primary : theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.optionLabel,
                {
                  color: selected ? theme.colors.textPrimary : theme.colors.textSecondary,
                },
              ]}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  compactBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  segmented: {
    flexDirection: 'row',
    padding: 4,
    borderWidth: 1,
  },
  option: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    gap: 6,
  },
  optionLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { APP_INFO } from '../../constants/app';
import { useTheme } from '../../hooks/useTheme';

export function BrandLogo({ size = 'md', showTagline = false }) {
  const { theme } = useTheme();
  const isLarge = size === 'lg';
  const isSmall = size === 'sm';
  const boxSize = isLarge ? 56 : isSmall ? 32 : 42;
  const iconSize = isLarge ? 30 : isSmall ? 18 : 24;
  const titleSize = isLarge ? 26 : isSmall ? 17 : 21;

  return (
    <View style={styles.row}>
      <View
        style={[
          styles.iconBox,
          {
            width: boxSize,
            height: boxSize,
            borderRadius: isSmall ? theme.radii.sm : theme.radii.md,
            backgroundColor: theme.colors.primary,
          },
        ]}
      >
        <Ionicons name="water" size={iconSize} color={theme.colors.onPrimary} />
      </View>
      <View style={styles.textWrap}>
        <Text
          style={[
            styles.wordmark,
            { fontSize: titleSize, color: theme.colors.textPrimary },
          ]}
        >
          {APP_INFO.name}
          <Text style={{ color: theme.colors.accent }}>.</Text>
        </Text>
        {showTagline ? (
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.textSecondary, marginTop: 1 },
            ]}
          >
            {APP_INFO.tagline}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    marginLeft: 10,
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.4,
  },
});

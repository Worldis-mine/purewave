import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../hooks/useTheme';

export function LoadingView({ message = 'Loading...', fullScreen = false }) {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.container,
        fullScreen ? { flex: 1, backgroundColor: theme.colors.background } : null,
      ]}
    >
      <ActivityIndicator size="large" color={theme.colors.primary} />
      {message ? (
        <Text
          style={[
            theme.typography.bodySmall,
            { color: theme.colors.textSecondary, marginTop: 12 },
          ]}
        >
          {message}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});

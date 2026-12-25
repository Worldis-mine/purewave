import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

export function FirebaseConfigBanner({ style }) {
  const { isConfigured, missingKeys } = useAuth();
  const { theme } = useTheme();

  if (isConfigured) {
    return null;
  }

  return (
    <View
      style={[
        styles.banner,
        {
          backgroundColor: theme.colors.warningSoft,
          borderColor: theme.colors.warning,
          borderRadius: theme.radii.md,
        },
        style,
      ]}
    >
      <Ionicons
        name="warning-outline"
        size={20}
        color={theme.colors.warning}
        style={styles.icon}
      />
      <View style={styles.body}>
        <Text
          style={[
            theme.typography.bodySmallMedium,
            { color: theme.colors.textPrimary },
          ]}
        >
          Firebase Setup Required
        </Text>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textSecondary, marginTop: 2 },
          ]}
        >
          Add your Firebase Spark keys to .env (see firebase/README.md) and
          restart Expo. Missing {missingKeys.length} variable(s).
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    padding: 12,
  },
  icon: {
    marginRight: 10,
    marginTop: 1,
  },
  body: {
    flex: 1,
  },
});

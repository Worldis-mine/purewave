import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  BrandLogo,
  Button,
  Card,
  ScreenContainer,
  ThemeToggle,
} from '../../components/common';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';

export default function AdminPortalNoticeScreen() {
  const { theme } = useTheme();
  const { profile, logout } = useAuth();

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <BrandLogo size="sm" />
        <ThemeToggle compact />
      </View>

      <Card variant="elevated" style={styles.card}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: theme.colors.primarySoft,
              borderRadius: theme.radii.pill,
            },
          ]}
        >
          <Ionicons name="desktop-outline" size={38} color={theme.colors.primary} />
        </View>

        <Badge
          label="Admin Account Verified"
          tone="primary"
          icon="shield-checkmark"
          style={styles.centerBadge}
        />

        <Text
          style={[
            theme.typography.h1,
            styles.centerText,
            { color: theme.colors.textPrimary, marginTop: 12 },
          ]}
        >
          Use the Web Admin Panel
        </Text>

        <Text
          style={[
            theme.typography.bodySmall,
            styles.centerText,
            { color: theme.colors.textSecondary, marginTop: 8 },
          ]}
        >
          Signed in as {profile?.email}. Admin order management, dealer
          approvals, product controls, and the service desk run in the separate
          live React + Vite Admin website (deployed on Vercel in Module 6).
        </Text>

        <Button
          title="Sign Out"
          variant="outline"
          leftIcon="log-out-outline"
          onPress={logout}
          fullWidth
          style={styles.signOutBtn}
        />
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  card: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 22,
  },
  iconCircle: {
    width: 78,
    height: 78,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  centerBadge: {
    alignSelf: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  signOutBtn: {
    marginTop: 22,
  },
});

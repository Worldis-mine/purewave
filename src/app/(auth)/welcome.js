import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { FirebaseConfigBanner } from '../../components/auth/FirebaseConfigBanner';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  ScreenContainer,
  ThemeToggle,
} from '../../components/common';
import { APP_INFO } from '../../constants/app';
import { useTheme } from '../../hooks/useTheme';

export default function WelcomeScreen() {
  const { theme } = useTheme();

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <BrandLogo size="md" showTagline />
        <ThemeToggle compact />
      </View>

      <FirebaseConfigBanner style={styles.banner} />

      <Card
        variant="tinted"
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.colors.primaryDark,
            borderRadius: theme.radii.xl,
          },
        ]}
      >
        <Badge
          label="WATER PURIFIER ECOSYSTEM"
          tone="accent"
          icon="water"
          style={styles.heroBadge}
        />
        <Text style={[theme.typography.hero, styles.heroTitle]}>
          Clean drinking water, direct to your door.
        </Text>
        <Text style={[theme.typography.bodySmall, styles.heroSubtitle]}>
          Shop RO purifiers, dispensers, pumps, filters &amp; spares—or log in
          as an approved {APP_INFO.name} dealer for bulk wholesale pricing.
        </Text>
      </Card>

      <Card variant="elevated" style={styles.portalCard}>
        <View style={styles.portalHeader}>
          <View
            style={[
              styles.portalIcon,
              {
                backgroundColor: theme.colors.primarySoft,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            <Ionicons name="person-outline" size={22} color={theme.colors.primary} />
          </View>
          <View style={styles.portalCopy}>
            <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
              Customer Store
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
            >
              Retail shopping, checkout, order tracking &amp; service booking.
            </Text>
          </View>
        </View>
        <View style={styles.portalActions}>
          <Button
            title="Customer Login"
            onPress={() =>
              router.push({ pathname: '/(auth)/login', params: { portal: 'customer' } })
            }
            leftIcon="log-in-outline"
            fullWidth
          />
          <Button
            title="Create Customer Account"
            variant="secondary"
            onPress={() => router.push('/(auth)/register-customer')}
            fullWidth
          />
        </View>
      </Card>

      <Card variant="elevated" style={styles.portalCard}>
        <View style={styles.portalHeader}>
          <View
            style={[
              styles.portalIcon,
              {
                backgroundColor: theme.colors.accentSoft,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            <Ionicons name="business-outline" size={22} color={theme.colors.accent} />
          </View>
          <View style={styles.portalCopy}>
            <View style={styles.titleRow}>
              <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
                Dealer Portal
              </Text>
              <Badge label="Wholesale" tone="accent" />
            </View>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, marginTop: 2 },
              ]}
            >
              Separate access for approved partners to place bulk orders.
            </Text>
          </View>
        </View>
        <View style={styles.portalActions}>
          <Button
            title="Dealer Login"
            variant="outline"
            leftIcon="briefcase-outline"
            onPress={() =>
              router.push({ pathname: '/(auth)/login', params: { portal: 'dealer' } })
            }
            fullWidth
          />
          <Button
            title="Apply as Dealer"
            variant="ghost"
            onPress={() => router.push('/(auth)/register-dealer')}
            fullWidth
          />
        </View>
      </Card>

      <Button
        title="Preview Design System"
        variant="ghost"
        size="sm"
        leftIcon="color-palette-outline"
        onPress={() => router.push('/design-system')}
        style={styles.uiKitBtn}
      />

      <Text
        style={[
          theme.typography.caption,
          styles.footnote,
          { color: theme.colors.textMuted },
        ]}
      >
        Admin accounts sign in via the separate PureWave Web Admin Panel.
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  banner: {
    marginBottom: 16,
  },
  heroCard: {
    padding: 20,
    marginBottom: 18,
  },
  heroBadge: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  heroTitle: {
    color: '#FFFFFF',
    marginTop: 12,
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    marginTop: 8,
  },
  portalCard: {
    marginBottom: 14,
  },
  portalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 12,
  },
  portalIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  portalCopy: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  portalActions: {
    gap: 10,
  },
  uiKitBtn: {
    marginTop: 4,
  },
  footnote: {
    textAlign: 'center',
    marginTop: 10,
  },
});

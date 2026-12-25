import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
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

export default function DealerPendingScreen() {
  const { theme } = useTheme();
  const { profile, dealerProfile, isRejectedDealer, logout, refreshStatus } =
    useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshStatus();
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <ScreenContainer scroll>
      <View style={styles.header}>
        <BrandLogo size="sm" />
        <ThemeToggle compact />
      </View>

      <Card variant="elevated" style={styles.heroCard}>
        <View
          style={[
            styles.statusCircle,
            {
              backgroundColor: isRejectedDealer
                ? theme.colors.dangerSoft
                : theme.colors.warningSoft,
              borderRadius: theme.radii.pill,
            },
          ]}
        >
          <Ionicons
            name={isRejectedDealer ? 'close-circle-outline' : 'time-outline'}
            size={38}
            color={isRejectedDealer ? theme.colors.danger : theme.colors.warning}
          />
        </View>

        <Badge
          label={isRejectedDealer ? 'Application Rejected' : 'Pending Approval'}
          tone={isRejectedDealer ? 'danger' : 'warning'}
          icon={isRejectedDealer ? 'close-circle' : 'hourglass-outline'}
          style={styles.centerBadge}
        />

        <Text
          style={[
            theme.typography.h1,
            styles.centerText,
            { color: theme.colors.textPrimary, marginTop: 12 },
          ]}
        >
          {isRejectedDealer
            ? 'Dealer request not approved'
            : 'Your application is under review'}
        </Text>

        <Text
          style={[
            theme.typography.bodySmall,
            styles.centerText,
            { color: theme.colors.textSecondary, marginTop: 8 },
          ]}
        >
          {isRejectedDealer
            ? dealerProfile?.rejectionReason ||
              'Our admin team declined this dealer application. Contact PureWave support for details.'
            : 'For your security, wholesale pricing and bulk orders stay locked until an Admin approves your account. This screen updates automatically in real time.'}
        </Text>
      </Card>

      <Card variant="outlined" style={styles.detailsCard}>
        <Text
          style={[
            theme.typography.h3,
            { color: theme.colors.textPrimary, marginBottom: 12 },
          ]}
        >
          Submitted Business Details
        </Text>
        <DetailRow
          label="Business"
          value={dealerProfile?.businessName || profile?.businessName || '—'}
          theme={theme}
        />
        <DetailRow
          label="Contact"
          value={profile?.name || '—'}
          theme={theme}
        />
        <DetailRow
          label="Email"
          value={profile?.email || '—'}
          theme={theme}
        />
        <DetailRow
          label="Phone"
          value={profile?.phone || '—'}
          theme={theme}
        />
        <DetailRow
          label="City / State"
          value={
            dealerProfile?.city
              ? `${dealerProfile.city}, ${dealerProfile.state || ''}`
              : '—'
          }
          theme={theme}
          last
        />
      </Card>

      <View style={styles.actions}>
        <Button
          title="Check Approval Status"
          onPress={handleRefresh}
          loading={refreshing}
          leftIcon="refresh-outline"
          fullWidth
        />
        <Button
          title="Sign Out"
          variant="outline"
          leftIcon="log-out-outline"
          onPress={logout}
          fullWidth
        />
      </View>
    </ScreenContainer>
  );
}

function DetailRow({ label, value, theme, last = false }) {
  return (
    <View
      style={[
        styles.detailRow,
        !last
          ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border }
          : null,
      ]}
    >
      <Text
        style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
      >
        {label}
      </Text>
      <Text
        style={[
          theme.typography.bodySmallMedium,
          { color: theme.colors.textPrimary, flexShrink: 1, textAlign: 'right' },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  heroCard: {
    alignItems: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  statusCircle: {
    width: 76,
    height: 76,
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
  detailsCard: {
    marginBottom: 18,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  actions: {
    gap: 10,
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  Input,
  ScreenContainer,
  SectionHeader,
  ThemeToggle,
} from '../../../components/common';
import { useAuth } from '../../../hooks/useAuth';
import { useDealerCart } from '../../../hooks/useDealerCart';
import { useTheme } from '../../../hooks/useTheme';
import { getInitials } from '../../../utils/formatters';
import { isValidPhone, validateRequired } from '../../../utils/validators';

export default function DealerProfileScreen() {
  const { theme } = useTheme();
  const { profile, dealerProfile, updateProfileDetails, logout } = useAuth();
  const { lineCount, totalUnits } = useDealerCart();

  const [draft, setDraft] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const form = {
    name: draft?.name ?? profile?.name ?? '',
    phone: draft?.phone ?? profile?.phone ?? '',
    businessName:
      draft?.businessName ??
      dealerProfile?.businessName ??
      profile?.businessName ??
      '',
    businessAddress: draft?.businessAddress ?? dealerProfile?.businessAddress ?? '',
    city: draft?.city ?? dealerProfile?.city ?? '',
    state: draft?.state ?? dealerProfile?.state ?? '',
    gstNumber: draft?.gstNumber ?? dealerProfile?.gstNumber ?? '',
  };

  const updateField = (key, value) =>
    setDraft((prev) => ({ ...(prev || {}), [key]: value }));

  const handleSave = async () => {
    const nextErrors = {};
    const nameErr = validateRequired(form.name, 'Contact name');
    if (nameErr) nextErrors.name = nameErr;
    const bizErr = validateRequired(form.businessName, 'Business name');
    if (bizErr) nextErrors.businessName = bizErr;
    if (!isValidPhone(form.phone)) {
      nextErrors.phone = 'Enter a valid 10-digit phone number.';
    }

    setErrors(nextErrors);
    setFeedback({ type: '', text: '' });
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await updateProfileDetails(form);
      setDraft(null);
      setFeedback({ type: 'success', text: 'Business details updated.' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scroll keyboardAvoiding>
      <Card variant="elevated" style={styles.identityCard}>
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: theme.colors.accent,
              borderRadius: theme.radii.pill,
            },
          ]}
        >
          <Text style={[theme.typography.h2, { color: theme.colors.onPrimary }]}>
            {getInitials(form.businessName || profile?.name)}
          </Text>
        </View>
        <View style={styles.identityCopy}>
          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
            {form.businessName || 'Dealer Partner'}
          </Text>
          <Text
            style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
          >
            {profile?.email}
          </Text>
          <Badge
            label="Approved Dealer"
            tone="success"
            icon="shield-checkmark"
            style={styles.roleBadge}
          />
        </View>
      </Card>

      <SectionHeader title="Quick Access" />
      <Card padded={false} variant="elevated" style={styles.card}>
        <MenuRow
          icon="pricetags-outline"
          label="Wholesale Catalog"
          subtitle="Browse 52 items with dealer margins"
          onPress={() => router.push('/(dealer)/(tabs)/catalog')}
          theme={theme}
        />
        <MenuRow
          icon="cube-outline"
          label="Bulk Cart"
          subtitle={
            lineCount > 0 ? `${lineCount} SKU(s) · ${totalUnits} units` : 'Empty'
          }
          onPress={() => router.push('/(dealer)/(tabs)/bulk-cart')}
          theme={theme}
        />
        <MenuRow
          icon="receipt-outline"
          label="Bulk Order History"
          subtitle="Track wholesale purchase orders"
          onPress={() => router.push('/(dealer)/(tabs)/orders')}
          theme={theme}
          last
        />
      </Card>

      <SectionHeader title="Business Details" style={styles.sectionTop} />
      <Card variant="elevated" style={styles.card}>
        <View style={styles.fields}>
          <Input
            label="Contact Person"
            value={form.name}
            onChangeText={(text) => updateField('name', text)}
            leftIcon="person-outline"
            error={errors.name}
          />
          <Input
            label="Business Name"
            value={form.businessName}
            onChangeText={(text) => updateField('businessName', text)}
            leftIcon="storefront-outline"
            error={errors.businessName}
          />
          <Input
            label="Phone"
            value={form.phone}
            onChangeText={(text) => updateField('phone', text)}
            leftIcon="call-outline"
            keyboardType="phone-pad"
            error={errors.phone}
          />
          <Input
            label="Business Address"
            value={form.businessAddress}
            onChangeText={(text) => updateField('businessAddress', text)}
            leftIcon="location-outline"
            multiline
          />
          <Input
            label="GST Number"
            value={form.gstNumber}
            onChangeText={(text) => updateField('gstNumber', text)}
            leftIcon="document-text-outline"
            autoCapitalize="characters"
          />
          <Button
            title="Save Business Profile"
            onPress={handleSave}
            loading={saving}
            fullWidth
          />
          {feedback.text ? (
            <Text
              style={[
                theme.typography.caption,
                {
                  color:
                    feedback.type === 'success'
                      ? theme.colors.success
                      : theme.colors.danger,
                  textAlign: 'center',
                },
              ]}
            >
              {feedback.text}
            </Text>
          ) : null}
        </View>
      </Card>

      <SectionHeader title="Appearance" style={styles.sectionTop} />
      <Card variant="elevated" style={styles.card}>
        <ThemeToggle />
      </Card>

      <Button
        title="Sign Out"
        variant="danger"
        leftIcon="log-out-outline"
        onPress={logout}
        fullWidth
        style={styles.logoutBtn}
      />
    </ScreenContainer>
  );
}

function MenuRow({ icon, label, subtitle, onPress, theme, last = false }) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.menuRow,
        !last
          ? { borderBottomWidth: 1, borderBottomColor: theme.colors.border }
          : null,
      ]}
    >
      <View
        style={[
          styles.menuIcon,
          {
            backgroundColor: theme.colors.accentSoft,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        <Ionicons name={icon} size={18} color={theme.colors.accent} />
      </View>
      <View style={styles.menuCopy}>
        <Text
          style={[
            theme.typography.bodySmallMedium,
            { color: theme.colors.textPrimary },
          ]}
        >
          {label}
        </Text>
        <Text
          style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
        >
          {subtitle}
        </Text>
      </View>
      <Ionicons
        name="chevron-forward"
        size={18}
        color={theme.colors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  avatar: {
    width: 58,
    height: 58,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityCopy: {
    flex: 1,
  },
  roleBadge: {
    marginTop: 6,
  },
  card: {
    marginBottom: 8,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  menuIcon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuCopy: {
    flex: 1,
  },
  fields: {
    gap: 12,
  },
  sectionTop: {
    marginTop: 18,
  },
  logoutBtn: {
    marginTop: 18,
  },
});

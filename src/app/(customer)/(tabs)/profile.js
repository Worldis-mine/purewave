import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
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
import { useCart } from '../../../hooks/useCart';
import { useTheme } from '../../../hooks/useTheme';
import {
  deleteCustomerAddress,
  subscribeToCustomerAddresses,
} from '../../../services/orderService';
import { getInitials } from '../../../utils/formatters';
import { isValidPhone, validateRequired } from '../../../utils/validators';

export default function CustomerProfileScreen() {
  const { theme } = useTheme();
  const { user, profile, updateProfileDetails, logout } = useAuth();
  const { itemCount } = useCart();

  const [draft, setDraft] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const name = draft?.name ?? profile?.name ?? '';
  const phone = draft?.phone ?? profile?.phone ?? '';

  useEffect(() => {
    if (!user?.uid) {
      return undefined;
    }
    const unsub = subscribeToCustomerAddresses(user.uid, setAddresses);
    return () => unsub();
  }, [user?.uid]);

  const effectiveAddresses = user?.uid ? addresses : [];

  const handleSave = async () => {
    const nextErrors = {};
    const nameErr = validateRequired(name, 'Name');
    if (nameErr) nextErrors.name = nameErr;
    if (!isValidPhone(phone)) nextErrors.phone = 'Enter a valid 10-digit phone number.';

    setErrors(nextErrors);
    setFeedback({ type: '', text: '' });
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await updateProfileDetails({ name, phone });
      setDraft(null);
      setFeedback({ type: 'success', text: 'Profile updated in Firestore.' });
    } catch (error) {
      setFeedback({ type: 'error', text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAddress = async (addrId) => {
    if (!user?.uid) return;
    const next = await deleteCustomerAddress(user.uid, effectiveAddresses, addrId);
    setAddresses(next);
  };

  return (
    <ScreenContainer scroll keyboardAvoiding>
      <Card variant="elevated" style={styles.identityCard}>
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: theme.colors.primary,
              borderRadius: theme.radii.pill,
            },
          ]}
        >
          <Text style={[theme.typography.h2, { color: theme.colors.onPrimary }]}>
            {getInitials(profile?.name)}
          </Text>
        </View>
        <View style={styles.identityCopy}>
          <Text style={[theme.typography.h2, { color: theme.colors.textPrimary }]}>
            {profile?.name || 'Customer'}
          </Text>
          <Text
            style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
          >
            {profile?.email}
          </Text>
          <Badge label="Customer" tone="primary" style={styles.roleBadge} />
        </View>
      </Card>

      <SectionHeader title="Quick Access" />
      <Card padded={false} variant="elevated" style={styles.card}>
        <MenuRow
          icon="receipt-outline"
          label="My Orders"
          subtitle="Track active and past purchases"
          onPress={() => router.push('/(customer)/(tabs)/orders')}
          theme={theme}
        />
        <MenuRow
          icon="cart-outline"
          label="Shopping Cart"
          subtitle={itemCount > 0 ? `${itemCount} item(s) waiting` : 'Empty'}
          onPress={() => router.push('/(customer)/(tabs)/cart')}
          theme={theme}
        />
        <MenuRow
          icon="construct-outline"
          label="Service Booking"
          subtitle="Installation, repair, TDS check & AMC"
          onPress={() => router.push('/(customer)/service-booking')}
          theme={theme}
        />
        <MenuRow
          icon="notifications-outline"
          label="Notifications"
          subtitle="Order updates & service alerts"
          onPress={() => router.push('/(customer)/notifications')}
          theme={theme}
        />
        <MenuRow
          icon="color-palette-outline"
          label="Design System"
          subtitle="Inspect PureWave UI components"
          onPress={() => router.push('/design-system')}
          theme={theme}
          last
        />
      </Card>

      <SectionHeader title="Saved Addresses" style={styles.sectionTop} />
      {effectiveAddresses.length === 0 ? (
        <Card variant="outlined" style={styles.card}>
          <Text
            style={[
              theme.typography.bodySmall,
              { color: theme.colors.textSecondary },
            ]}
          >
            No saved delivery addresses yet. Save one during checkout.
          </Text>
        </Card>
      ) : (
        <View style={styles.addrList}>
          {effectiveAddresses.map((addr, idx) => (
            <Card key={addr.id || idx} variant="elevated" style={styles.addrCard}>
              <View style={styles.addrCopy}>
                <Text
                  style={[
                    theme.typography.bodySmallMedium,
                    { color: theme.colors.textPrimary },
                  ]}
                >
                  {addr.fullName} · {addr.pincode}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {addr.line1}, {addr.city}, {addr.state}
                </Text>
              </View>
              {addr.id ? (
                <Pressable
                  onPress={() => handleRemoveAddress(addr.id)}
                  hitSlop={8}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={theme.colors.danger}
                  />
                </Pressable>
              ) : null}
            </Card>
          ))}
        </View>
      )}

      <SectionHeader title="Account Details" style={styles.sectionTop} />
      <Card variant="elevated" style={styles.card}>
        <View style={styles.fields}>
          <Input
            label="Full Name"
            value={name}
            onChangeText={(text) => setDraft((prev) => ({ ...(prev || {}), name: text }))}
            leftIcon="person-outline"
            error={errors.name}
          />
          <Input
            label="Mobile Number"
            value={phone}
            onChangeText={(text) => setDraft((prev) => ({ ...(prev || {}), phone: text }))}
            leftIcon="call-outline"
            keyboardType="phone-pad"
            error={errors.phone}
          />
          {profile?.referralCode ? (
            <View
              style={[
                styles.refBox,
                {
                  backgroundColor: theme.colors.surfaceAlt,
                  borderRadius: theme.radii.md,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.textSecondary },
                ]}
              >
                Your Referral Code
              </Text>
              <Text
                style={[
                  theme.typography.h3,
                  { color: theme.colors.primary, marginTop: 2 },
                ]}
              >
                {profile.referralCode}
              </Text>
            </View>
          ) : null}
          <Button
            title="Save Changes"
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
            backgroundColor: theme.colors.primarySoft,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        <Ionicons name={icon} size={18} color={theme.colors.primary} />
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
  addrList: {
    gap: 8,
    marginBottom: 8,
  },
  addrCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 10,
  },
  addrCopy: {
    flex: 1,
  },
  fields: {
    gap: 12,
  },
  refBox: {
    padding: 12,
  },
  sectionTop: {
    marginTop: 18,
  },
  logoutBtn: {
    marginTop: 18,
  },
});

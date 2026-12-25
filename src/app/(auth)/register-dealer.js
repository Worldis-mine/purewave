import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FirebaseConfigBanner } from '../../components/auth/FirebaseConfigBanner';
import {
  Badge,
  Button,
  Card,
  Input,
  ScreenContainer,
} from '../../components/common';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  validateRequired,
} from '../../utils/validators';

export default function RegisterDealerScreen() {
  const { theme } = useTheme();
  const { registerDealer, isConfigured } = useAuth();

  const [form, setForm] = useState({
    name: '',
    businessName: '',
    email: '',
    phone: '',
    businessAddress: '',
    city: '',
    state: '',
    gstNumber: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: '' }));
    }
  };

  const handleSubmit = async () => {
    const nextErrors = {};
    const requiredChecks = [
      ['name', 'Contact person name'],
      ['businessName', 'Business name'],
      ['businessAddress', 'Business address'],
      ['city', 'City'],
      ['state', 'State'],
    ];
    for (const [key, label] of requiredChecks) {
      const err = validateRequired(form[key], label);
      if (err) nextErrors[key] = err;
    }

    if (!isValidEmail(form.email)) nextErrors.email = 'Enter a valid business email.';
    if (!isValidPhone(form.phone)) {
      nextErrors.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (!isValidPassword(form.password)) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    setErrors(nextErrors);
    setFormError('');
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await registerDealer({
        name: form.name,
        businessName: form.businessName,
        email: form.email,
        phone: form.phone,
        businessAddress: form.businessAddress,
        city: form.city,
        state: form.state,
        gstNumber: form.gstNumber,
        password: form.password,
      });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer scroll keyboardAvoiding edges={['left', 'right', 'bottom']}>
      <Badge label="WHOLESALE PARTNER APPLICATION" tone="accent" icon="business" />
      <Text
        style={[
          theme.typography.h1,
          { color: theme.colors.textPrimary, marginTop: 10 },
        ]}
      >
        Become a PureWave Dealer
      </Text>
      <Text
        style={[
          theme.typography.bodySmall,
          { color: theme.colors.textSecondary, marginTop: 4, marginBottom: 14 },
        ]}
      >
        New dealer accounts start as Pending Approval. Once approved by our
        admin team, wholesale pricing and bulk orders unlock automatically.
      </Text>

      <FirebaseConfigBanner style={styles.gap} />

      <Card variant="elevated" style={styles.card}>
        <View style={styles.fields}>
          <Input
            label="Contact Person Name"
            value={form.name}
            onChangeText={(text) => updateField('name', text)}
            placeholder="Full name"
            leftIcon="person-outline"
            error={errors.name}
          />
          <Input
            label="Business / Shop Name"
            value={form.businessName}
            onChangeText={(text) => updateField('businessName', text)}
            placeholder="e.g. AquaPure Distributors"
            leftIcon="storefront-outline"
            error={errors.businessName}
          />
          <Input
            label="Business Email"
            value={form.email}
            onChangeText={(text) => updateField('email', text)}
            placeholder="dealer@business.com"
            leftIcon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.email}
          />
          <Input
            label="Contact Phone"
            value={form.phone}
            onChangeText={(text) => updateField('phone', text)}
            placeholder="10-digit mobile number"
            leftIcon="call-outline"
            keyboardType="phone-pad"
            maxLength={14}
            error={errors.phone}
          />
          <Input
            label="Business Address"
            value={form.businessAddress}
            onChangeText={(text) => updateField('businessAddress', text)}
            placeholder="Street address, landmark"
            leftIcon="location-outline"
            multiline
            numberOfLines={2}
            error={errors.businessAddress}
          />
          <View style={styles.rowFields}>
            <View style={styles.halfField}>
              <Input
                label="City"
                value={form.city}
                onChangeText={(text) => updateField('city', text)}
                placeholder="Chennai"
                error={errors.city}
              />
            </View>
            <View style={styles.halfField}>
              <Input
                label="State"
                value={form.state}
                onChangeText={(text) => updateField('state', text)}
                placeholder="Tamil Nadu"
                error={errors.state}
              />
            </View>
          </View>
          <Input
            label="GST Number (Optional)"
            value={form.gstNumber}
            onChangeText={(text) => updateField('gstNumber', text)}
            placeholder="e.g. 33ABCDE1234F1Z5"
            leftIcon="document-text-outline"
            autoCapitalize="characters"
          />
          <Input
            label="Password"
            value={form.password}
            onChangeText={(text) => updateField('password', text)}
            placeholder="Minimum 6 characters"
            leftIcon="lock-closed-outline"
            secureTextEntry
            error={errors.password}
          />
          <Input
            label="Confirm Password"
            value={form.confirmPassword}
            onChangeText={(text) => updateField('confirmPassword', text)}
            placeholder="Re-enter password"
            leftIcon="shield-checkmark-outline"
            secureTextEntry
            error={errors.confirmPassword}
          />

          {formError ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderRadius: theme.radii.md,
                },
              ]}
            >
              <Ionicons name="alert-circle" size={18} color={theme.colors.danger} />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.danger, flex: 1 },
                ]}
              >
                {formError}
              </Text>
            </View>
          ) : null}

          <Button
            title="Submit Dealer Application"
            onPress={handleSubmit}
            loading={submitting}
            disabled={!isConfigured}
            fullWidth
          />
        </View>
      </Card>

      <View style={styles.footerRow}>
        <Text
          style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}
        >
          Already registered?
        </Text>
        <Pressable
          onPress={() =>
            router.replace({
              pathname: '/(auth)/login',
              params: { portal: 'dealer' },
            })
          }
        >
          <Text
            style={[
              theme.typography.bodySmallMedium,
              { color: theme.colors.primary },
            ]}
          >
            Dealer Login
          </Text>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  gap: {
    marginBottom: 16,
  },
  card: {
    marginBottom: 16,
  },
  fields: {
    gap: 14,
  },
  rowFields: {
    flexDirection: 'row',
    gap: 10,
  },
  halfField: {
    flex: 1,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
});

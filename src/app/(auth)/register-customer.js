import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FirebaseConfigBanner } from '../../components/auth/FirebaseConfigBanner';
import {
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

export default function RegisterCustomerScreen() {
  const { theme } = useTheme();
  const { registerCustomer, isConfigured } = useAuth();

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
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
    const nameErr = validateRequired(form.name, 'Full name');
    if (nameErr) nextErrors.name = nameErr;
    if (!isValidEmail(form.email)) nextErrors.email = 'Enter a valid email address.';
    if (!isValidPhone(form.phone)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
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
      await registerCustomer({
        name: form.name,
        email: form.email,
        phone: form.phone,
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
      <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>
        Create your account
      </Text>
      <Text
        style={[
          theme.typography.bodySmall,
          { color: theme.colors.textSecondary, marginTop: 4, marginBottom: 18 },
        ]}
      >
        Register as a customer to shop purifiers, track orders, and book service.
      </Text>

      <FirebaseConfigBanner style={styles.gap} />

      <Card variant="elevated" style={styles.card}>
        <View style={styles.fields}>
          <Input
            label="Full Name"
            value={form.name}
            onChangeText={(text) => updateField('name', text)}
            placeholder="e.g. Arun Kumar"
            leftIcon="person-outline"
            error={errors.name}
          />
          <Input
            label="Email Address"
            value={form.email}
            onChangeText={(text) => updateField('email', text)}
            placeholder="you@example.com"
            leftIcon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            error={errors.email}
          />
          <Input
            label="Mobile Number"
            value={form.phone}
            onChangeText={(text) => updateField('phone', text)}
            placeholder="10-digit mobile number"
            leftIcon="call-outline"
            keyboardType="phone-pad"
            maxLength={14}
            error={errors.phone}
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
            title="Create Customer Account"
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
          Already have an account?
        </Text>
        <Pressable
          onPress={() =>
            router.replace({
              pathname: '/(auth)/login',
              params: { portal: 'customer' },
            })
          }
        >
          <Text
            style={[
              theme.typography.bodySmallMedium,
              { color: theme.colors.primary },
            ]}
          >
            Sign in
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

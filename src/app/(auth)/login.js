import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FirebaseConfigBanner } from '../../components/auth/FirebaseConfigBanner';
import {
  Badge,
  BrandLogo,
  Button,
  Card,
  Input,
  ScreenContainer,
} from '../../components/common';
import { USER_ROLES } from '../../constants/app';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { isValidEmail, isValidPassword } from '../../utils/validators';

export default function LoginScreen() {
  const params = useLocalSearchParams();
  const isDealerPortal = params.portal === USER_ROLES.DEALER;
  const portal = isDealerPortal ? USER_ROLES.DEALER : USER_ROLES.CUSTOMER;

  const { theme } = useTheme();
  const { login, resetPassword, isConfigured } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);

  const handleLogin = async () => {
    const nextErrors = {};
    if (!isValidEmail(email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!isValidPassword(password)) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);
    setFormError('');
    setInfoMessage('');

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await login({ email, password, expectedPortal: portal });
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setFormError('');
    setInfoMessage('');
    if (!isValidEmail(email)) {
      setErrors((prev) => ({
        ...prev,
        email: 'Enter your registered email first to receive a reset link.',
      }));
      return;
    }
    setSendingReset(true);
    try {
      await resetPassword(email);
      setInfoMessage('Password reset email sent. Check your inbox.');
    } catch (error) {
      setFormError(error.message);
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <>
      <Stack.Screen
        options={{ title: isDealerPortal ? 'Dealer Login' : 'Customer Login' }}
      />
      <ScreenContainer scroll keyboardAvoiding edges={['left', 'right', 'bottom']}>
        <View style={styles.brandWrap}>
          <BrandLogo size="md" />
          <Badge
            label={isDealerPortal ? 'Dealer Portal' : 'Customer Store'}
            tone={isDealerPortal ? 'accent' : 'primary'}
            icon={isDealerPortal ? 'business-outline' : 'person-outline'}
          />
        </View>

        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>
          {isDealerPortal ? 'Partner Sign In' : 'Welcome back'}
        </Text>
        <Text
          style={[
            theme.typography.bodySmall,
            { color: theme.colors.textSecondary, marginTop: 4, marginBottom: 18 },
          ]}
        >
          {isDealerPortal
            ? 'Access wholesale pricing and bulk ordering once your account is approved.'
            : 'Sign in to browse water purifiers, track orders, and book service.'}
        </Text>

        <FirebaseConfigBanner style={styles.gap} />

        <Card variant="elevated" style={styles.formCard}>
          <View style={styles.fields}>
            <Input
              label="Email Address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder={isDealerPortal ? 'partner@business.com' : 'you@example.com'}
              leftIcon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
            />

            <Input
              label="Password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
              }}
              placeholder="Enter your password"
              leftIcon="lock-closed-outline"
              secureTextEntry
              error={errors.password}
            />

            <Pressable
              onPress={handleForgotPassword}
              disabled={!isConfigured || sendingReset}
              style={styles.forgotBtn}
            >
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: isConfigured
                      ? theme.colors.primary
                      : theme.colors.textMuted,
                    fontWeight: '700',
                  },
                ]}
              >
                {sendingReset ? 'Sending reset link...' : 'Forgot password?'}
              </Text>
            </Pressable>

            {formError ? (
              <View
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: theme.colors.dangerSoft,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <Ionicons
                  name="alert-circle"
                  size={18}
                  color={theme.colors.danger}
                />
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

            {infoMessage ? (
              <View
                style={[
                  styles.alertBox,
                  {
                    backgroundColor: theme.colors.successSoft,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={theme.colors.success}
                />
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.success, flex: 1 },
                  ]}
                >
                  {infoMessage}
                </Text>
              </View>
            ) : null}

            <Button
              title={isDealerPortal ? 'Sign In to Dealer Portal' : 'Sign In'}
              onPress={handleLogin}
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
            {isDealerPortal ? 'New distributor?' : 'New to PureWave?'}
          </Text>
          <Pressable
            onPress={() =>
              router.replace(
                isDealerPortal
                  ? '/(auth)/register-dealer'
                  : '/(auth)/register-customer'
              )
            }
          >
            <Text
              style={[
                theme.typography.bodySmallMedium,
                { color: theme.colors.primary },
              ]}
            >
              {isDealerPortal ? 'Apply now' : 'Create account'}
            </Text>
          </Pressable>
        </View>

        <Button
          title={
            isDealerPortal
              ? 'Switch to Customer Login'
              : 'Switch to Dealer Login'
          }
          variant="ghost"
          size="sm"
          onPress={() =>
            router.replace({
              pathname: '/(auth)/login',
              params: { portal: isDealerPortal ? 'customer' : 'dealer' },
            })
          }
          style={styles.switchBtn}
        />
      </ScreenContainer>
    </>
  );
}

const styles = StyleSheet.create({
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  gap: {
    marginBottom: 16,
  },
  formCard: {
    marginBottom: 16,
  },
  fields: {
    gap: 14,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginTop: -4,
  },
  alertBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  switchBtn: {
    marginTop: 8,
  },
});

import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  LoadingView,
  ScreenContainer,
  SectionHeader,
  ThemeToggle,
} from '../components/common';
import { useTheme } from '../hooks/useTheme';
import { isValidEmail, isValidPassword } from '../utils/validators';

export default function DesignSystemScreen() {
  const { theme } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [showLoader, setShowLoader] = useState(false);

  const handleValidate = () => {
    const nextEmailErr = isValidEmail(email)
      ? ''
      : 'Enter a valid email address.';
    const nextPasswordErr = isValidPassword(password)
      ? ''
      : 'Password must be at least 6 characters.';
    setEmailError(nextEmailErr);
    setPasswordError(nextPasswordErr);
    setStatusMessage('');

    if (nextEmailErr || nextPasswordErr) {
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setStatusMessage('Validation passed. Real Firebase Auth arrives in Module 2.');
    }, 600);
  };

  return (
    <ScreenContainer scroll keyboardAvoiding edges={['left', 'right', 'bottom']}>
      <SectionHeader
        title="Theme Switcher"
        subtitle="Verify live light/dark surface contrast"
      />
      <Card style={styles.sectionCard}>
        <ThemeToggle />
      </Card>

      <SectionHeader title="Color Tokens" style={styles.topGap} />
      <View style={styles.swatchRow}>
        <Swatch label="Primary" color={theme.colors.primary} theme={theme} />
        <Swatch label="Accent" color={theme.colors.accent} theme={theme} />
        <Swatch label="Success" color={theme.colors.success} theme={theme} />
        <Swatch label="Warning" color={theme.colors.warning} theme={theme} />
        <Swatch label="Danger" color={theme.colors.danger} theme={theme} />
      </View>

      <SectionHeader title="Badges" style={styles.topGap} />
      <Card style={styles.sectionCard}>
        <View style={styles.badgeWrap}>
          <Badge label="Approved" tone="success" icon="checkmark-circle" />
          <Badge label="Pending" tone="warning" icon="time" />
          <Badge label="Wholesale" tone="primary" icon="pricetag" />
          <Badge label="RO + UV" tone="accent" icon="water" />
          <Badge label="Rejected" tone="danger" icon="close-circle" />
          <Badge label="Out of Stock" tone="neutral" />
        </View>
      </Card>

      <SectionHeader title="Buttons" style={styles.topGap} />
      <Card style={styles.sectionCard}>
        <View style={styles.btnStack}>
          <Button
            title="Primary Action"
            leftIcon="cart-outline"
            onPress={() => setStatusMessage('Primary button pressed.')}
            fullWidth
          />
          <Button
            title="Secondary Action"
            variant="secondary"
            onPress={() => setStatusMessage('Secondary button pressed.')}
            fullWidth
          />
          <Button
            title="Outline Action"
            variant="outline"
            onPress={() => setStatusMessage('Outline button pressed.')}
            fullWidth
          />
          <View style={styles.inlineBtns}>
            <Button
              title={showLoader ? 'Hide Loader' : 'Show Loader'}
              variant="ghost"
              size="sm"
              onPress={() => setShowLoader((prev) => !prev)}
            />
            <Button
              title="Back Home"
              variant="danger"
              size="sm"
              onPress={() => router.back()}
            />
          </View>
        </View>
      </Card>

      <SectionHeader
        title="Inputs & Validation"
        subtitle="Try submitting invalid vs valid values"
        style={styles.topGap}
      />
      <Card style={styles.sectionCard}>
        <View style={styles.btnStack}>
          <Input
            label="Email Address"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              if (emailError) setEmailError('');
            }}
            placeholder="name@example.com"
            leftIcon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
            error={emailError}
          />
          <Input
            label="Password"
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (passwordError) setPasswordError('');
            }}
            placeholder="Minimum 6 characters"
            leftIcon="lock-closed-outline"
            secureTextEntry
            error={passwordError}
          />
          <Button
            title="Test Form Validation"
            onPress={handleValidate}
            loading={submitting}
            fullWidth
          />
          {statusMessage ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.success, textAlign: 'center' },
              ]}
            >
              {statusMessage}
            </Text>
          ) : null}
        </View>
      </Card>

      <SectionHeader title="Feedback States" style={styles.topGap} />
      <Card variant="outlined" style={styles.sectionCard}>
        {showLoader ? (
          <LoadingView message="Simulating data fetch..." />
        ) : (
          <EmptyState
            icon="bag-outline"
            title="Your cart is empty"
            description="Empty states keep screens clear and actionable when lists have no items."
            actionTitle="Return Home"
            onAction={() => router.replace('/')}
          />
        )}
      </Card>
    </ScreenContainer>
  );
}

function Swatch({ label, color, theme }) {
  return (
    <View style={styles.swatchItem}>
      <View
        style={[
          styles.swatchColor,
          { backgroundColor: color, borderRadius: theme.radii.md },
        ]}
      />
      <Text
        style={[
          theme.typography.caption,
          { color: theme.colors.textSecondary, marginTop: 6 },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    marginBottom: 8,
  },
  topGap: {
    marginTop: 18,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  swatchItem: {
    flex: 1,
    alignItems: 'center',
  },
  swatchColor: {
    width: '100%',
    height: 44,
  },
  badgeWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  btnStack: {
    gap: 12,
  },
  inlineBtns: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});

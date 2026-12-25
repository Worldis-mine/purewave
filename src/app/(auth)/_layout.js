import { Stack } from 'expo-router';

import { useTheme } from '../../hooks/useTheme';

export default function AuthLayout() {
  const { theme } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.textPrimary,
        headerTitleStyle: { fontWeight: '700' },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: theme.colors.background },
      }}
    >
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ title: 'Sign In' }} />
      <Stack.Screen
        name="register-customer"
        options={{ title: 'Customer Sign Up' }}
      />
      <Stack.Screen
        name="register-dealer"
        options={{ title: 'Dealer Application' }}
      />
      <Stack.Screen name="dealer-pending" options={{ headerShown: false }} />
      <Stack.Screen name="admin-portal" options={{ headerShown: false }} />
    </Stack>
  );
}

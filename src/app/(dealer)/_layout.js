import { Stack } from 'expo-router';

import { useTheme } from '../../hooks/useTheme';

export default function DealerLayout() {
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
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="product/[id]" options={{ title: 'Wholesale Details' }} />
      <Stack.Screen name="checkout" options={{ title: 'Bulk Checkout' }} />
      <Stack.Screen
        name="order-confirmation"
        options={{ title: 'Bulk Order Placed', headerBackVisible: false }}
      />
      <Stack.Screen name="order/[id]" options={{ title: 'Bulk Order Details' }} />
      <Stack.Screen name="notifications" options={{ title: 'Partner Alerts' }} />
    </Stack>
  );
}

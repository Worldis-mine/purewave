import { Stack, router, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoadingView } from '../components/common';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';
import { DealerCartProvider } from '../context/DealerCartContext';
import { ThemeProvider } from '../context/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';

function RootNavigator() {
  const { theme, isReady: themeReady } = useTheme();
  const {
    isAuthenticated,
    isAdmin,
    isApprovedDealer,
    isDealer,
    isCustomer,
    isInitializing,
  } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.background).catch(() => {});
  }, [theme.colors.background]);

  useEffect(() => {
    if (!themeReady || isInitializing) {
      return;
    }

    const rootSegment = segments[0] || '';
    const subSegment = segments[1] || '';

    if (rootSegment === 'design-system') {
      return;
    }

    if (!isAuthenticated) {
      if (rootSegment !== '(auth)') {
        router.replace('/(auth)/welcome');
      } else if (subSegment === 'dealer-pending' || subSegment === 'admin-portal') {
        router.replace('/(auth)/welcome');
      }
      return;
    }

    if (isAdmin) {
      if (!(rootSegment === '(auth)' && subSegment === 'admin-portal')) {
        router.replace('/(auth)/admin-portal');
      }
      return;
    }

    if (isDealer && !isApprovedDealer) {
      if (!(rootSegment === '(auth)' && subSegment === 'dealer-pending')) {
        router.replace('/(auth)/dealer-pending');
      }
      return;
    }

    if (isApprovedDealer) {
      if (rootSegment !== '(dealer)') {
        router.replace('/(dealer)');
      }
      return;
    }

    if (isCustomer) {
      if (rootSegment !== '(customer)') {
        router.replace('/(customer)');
      }
    }
  }, [
    themeReady,
    isInitializing,
    isAuthenticated,
    isAdmin,
    isDealer,
    isApprovedDealer,
    isCustomer,
    segments,
  ]);

  if (!themeReady || isInitializing) {
    return (
      <>
        <StatusBar style={theme.colors.statusBarStyle} />
        <LoadingView message="Preparing PureWave..." fullScreen />
      </>
    );
  }

  return (
    <>
      <StatusBar style={theme.colors.statusBarStyle} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.textPrimary,
          headerTitleStyle: { fontWeight: '700' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: theme.colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(customer)" options={{ headerShown: false }} />
        <Stack.Screen name="(dealer)" options={{ headerShown: false }} />
        <Stack.Screen name="design-system" options={{ title: 'Design System' }} />
        <Stack.Screen name="+not-found" options={{ title: 'Not Found' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <CartProvider>
            <DealerCartProvider>
              <RootNavigator />
            </DealerCartProvider>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

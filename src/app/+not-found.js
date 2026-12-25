import { Stack, router } from 'expo-router';

import { EmptyState, ScreenContainer } from '../components/common';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Page Not Found' }} />
      <ScreenContainer>
        <EmptyState
          icon="alert-circle-outline"
          title="Screen not found"
          description="The route you tried to open does not exist in this app."
          actionTitle="Go to Home"
          onAction={() => router.replace('/')}
        />
      </ScreenContainer>
    </>
  );
}

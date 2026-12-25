import { Stack } from 'expo-router';

import { NotificationsView } from '../../components/NotificationsView';

export default function CustomerNotificationsScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Notifications' }} />
      <NotificationsView orderDetailBasePath="/(customer)/order" />
    </>
  );
}

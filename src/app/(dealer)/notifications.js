import { Stack } from 'expo-router';

import { NotificationsView } from '../../components/NotificationsView';

export default function DealerNotificationsScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Partner Alerts' }} />
      <NotificationsView orderDetailBasePath="/(dealer)/order" />
    </>
  );
}

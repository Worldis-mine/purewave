import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { savePushToken } from './authService';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function isExpoGoRuntime() {
  return Constants.executionEnvironment === 'storeClient';
}

export async function ensureNotificationChannel() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('purewave-alerts', {
      name: 'PureWave Order & Service Alerts',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 200, 150, 200],
      lightColor: '#0284C7',
    });
  }
}

export async function registerForPushNotifications(uid) {
  try {
    await ensureNotificationChannel();
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      return { granted: false, token: null, mode: 'denied' };
    }

    if (isExpoGoRuntime() || !Device.isDevice) {
      return {
        granted: true,
        token: null,
        mode: isExpoGoRuntime() ? 'expo_go_local_only' : 'simulator_local_only',
      };
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId || Constants.easConfig?.projectId;
    if (!projectId) {
      return { granted: true, token: null, mode: 'missing_eas_project_id' };
    }

    const pushToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    if (uid && pushToken) {
      await savePushToken(uid, pushToken);
    }
    return { granted: true, token: pushToken, mode: 'remote_registered' };
  } catch {
    return { granted: false, token: null, mode: 'error' };
  }
}

export async function sendLocalNotification({ title, body, data = {} }) {
  try {
    await ensureNotificationChannel();
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') {
      const req = await Notifications.requestPermissionsAsync();
      if (req.status !== 'granted') {
        return { sent: false, reason: 'permission_denied' };
      }
    }
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: true,
        ...(Platform.OS === 'android' ? { channelId: 'purewave-alerts' } : {}),
      },
      trigger: null,
    });
    return { sent: true, mode: 'local_notification' };
  } catch (err) {
    return { sent: false, reason: err?.message || 'local_error' };
  }
}

import { useEffect, useState } from 'react';

import { subscribeToUserNotifications } from '../services/notificationService';
import { useAuth } from './useAuth';

export function useUnreadNotifications() {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user?.uid) {
      return undefined;
    }
    const unsub = subscribeToUserNotifications(user.uid, {
      onNext: (list) => {
        setUnreadCount(list.filter((n) => !n.isRead).length);
      },
      onError: () => setUnreadCount(0),
    });
    return () => unsub();
  }, [user?.uid]);

  return user?.uid ? unreadCount : 0;
}

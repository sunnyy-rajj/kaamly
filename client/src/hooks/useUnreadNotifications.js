import { useEffect, useState } from 'react';
import { notificationsApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

/** Polls the unread notification count for the header bell. */
export function useUnreadNotifications(intervalMs = 30000) {
  const { isAuthenticated } = useAuth();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isAuthenticated) {
      setCount(0);
      return undefined;
    }

    let active = true;
    const load = () =>
      notificationsApi
        .unreadCount()
        .then((data) => {
          if (active) setCount(data.unreadCount);
        })
        .catch(() => {});

    load();
    const timer = window.setInterval(load, intervalMs);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [isAuthenticated, intervalMs]);

  return { count, setCount };
}

export default useUnreadNotifications;

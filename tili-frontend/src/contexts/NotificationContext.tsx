import type { ReactNode } from 'react';

import { useState, useEffect, useContext, useCallback, createContext } from 'react';

import { useAuth } from './AuthContext';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ----------------------------------------------------------------------

export type Notification = {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  relatedEntityType: string | null;
  relatedEntityId: number | null;
  actionUrl: string | null;
  triggeredBy: number | null;
  metadata: any;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
};

type NotificationContextType = {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  fetchNotifications: () => Promise<void>;
  markAsRead: (id: number) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: number) => Promise<void>;
};

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

// ----------------------------------------------------------------------

type NotificationProviderProps = {
  children: ReactNode;
};

export function NotificationProvider({ children }: NotificationProviderProps) {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setNotifications(data.data.notifications);
          setUnreadCount(data.data.unreadCount);
        }
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  }, [token]);

  const markAsRead = useCallback(
    async (id: number) => {
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/notifications/${id}/read`, {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setNotifications((prev) =>
              prev.map((notif) => (notif.id === id ? { ...notif, isRead: true } : notif))
            );
            setUnreadCount((prev) => Math.max(0, prev - 1));
          }
        }
      } catch (error) {
        console.error('Error marking notification as read:', error);
      }
    },
    [token]
  );

  const markAllAsRead = useCallback(async () => {
    if (!token) return;

    try {
      const unreadIds = notifications.filter((n) => !n.isRead).map((n) => n.id);
      if (unreadIds.length === 0) return;

      await Promise.all(
        unreadIds.map((id) =>
          fetch(`${API_URL}/notifications/${id}/read`, {
            method: 'PATCH',
            headers: { Authorization: `Bearer ${token}` },
          })
        )
      );

      setNotifications((prev) => prev.map((notif) => ({ ...notif, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  }, [notifications, token]);

  const deleteNotification = useCallback(
    async (id: number) => {
      if (!token) return;

      try {
        const response = await fetch(`${API_URL}/notifications/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setNotifications((prev) => prev.filter((notif) => notif.id !== id));
            const deletedNotif = notifications.find((n) => n.id === id);
            if (deletedNotif && !deletedNotif.isRead) {
              setUnreadCount((prev) => Math.max(0, prev - 1));
            }
          }
        }
      } catch (error) {
        console.error('Error deleting notification:', error);
      }
    },
    [notifications, token]
  );

  // Fetch notifications on mount and set up polling
  useEffect(() => {
    if (token) {
      fetchNotifications();

      // Poll every 30 seconds for new notifications
      const interval = setInterval(fetchNotifications, 30000);

      return () => clearInterval(interval);
    }
    return undefined;
  }, [fetchNotifications, token]);

  const value = {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within NotificationProvider');
  }
  return context;
}

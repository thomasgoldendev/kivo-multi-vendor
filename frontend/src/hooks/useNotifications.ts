import { useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationApi } from "@/api/notification.api";
import { useAuthStore } from "@/stores/auth.store";

export const notifKeys = {
  unreadCount: ["notifications", "unread-count"] as const,
  list: (page: number) => ["notifications", "list", page] as const,
};

/** Poll unread count every 30s; also refreshes when SSE pushes a new notification */
export function useUnreadCount() {
  return useQuery({
    queryKey: notifKeys.unreadCount,
    queryFn: notificationApi.getUnreadCount,
    refetchInterval: 30_000,
  });
}

export function useNotifications(page = 1) {
  return useQuery({
    queryKey: notifKeys.list(page),
    queryFn: () => notificationApi.getAll(page),
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationApi.markRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notifKeys.unreadCount });
      queryClient.invalidateQueries({ queryKey: ["notifications", "list"] });
    },
  });
}

export function useMarkAllRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: notificationApi.markAllRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notifKeys.unreadCount });
      queryClient.invalidateQueries({ queryKey: ["notifications", "list"] });
    },
  });
}

/** Opens an SSE connection and refreshes unread count on new events */
export function useNotificationStream() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    if (!user) return;

    const url = `${import.meta.env.VITE_API_URL}/notification/stream`;
    const es = new EventSource(url, { withCredentials: true });
    esRef.current = es;

    es.onmessage = () => {
      // A new notification arrived — refresh the unread count and list
      queryClient.invalidateQueries({ queryKey: notifKeys.unreadCount });
      queryClient.invalidateQueries({ queryKey: ["notifications", "list"] });
    };

    es.onerror = () => {
      // EventSource auto-reconnects; nothing extra needed
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [user, queryClient]);
}

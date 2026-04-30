import { api } from "@/lib/axios";
import type { PaginatedResult } from "@/types";

export type AppNotification = {
  id: number;
  userId: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

export const notificationApi = {
  getAll: (page = 1, limit = 20) =>
    api
      .get<PaginatedResult<AppNotification>>("/notification", {
        params: { page, limit },
      })
      .then((r) => r.data),

  getUnreadCount: () =>
    api
      .get<{ count: number }>("/notification/unread-count")
      .then((r) => r.data),

  markRead: (id: number) =>
    api.patch(`/notification/${id}/read`).then((r) => r.data),

  markAllRead: () => api.patch("/notification/read-all").then((r) => r.data),
};

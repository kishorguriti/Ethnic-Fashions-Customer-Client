import { useEffect, useState } from "react";
import axiosInstance from "./axiosInstance";

export type NotificationType = "order" | "return" | "offer" | "info";

export interface CustomerNotification {
  _id: string;
  type: NotificationType;
  title: string;
  message: string;
  link: string;
  readAt: string | null;
  createdAt: string;
}

export interface NotificationPage {
  items: CustomerNotification[];
  total: number;
  unreadCount: number;
  page: number;
  pages: number;
}

/** Fired after any read/delete so badges elsewhere refresh immediately. */
export const NOTIFICATIONS_CHANGED = "notifications:changed";
const announce = (unreadCount: number) =>
  window.dispatchEvent(new CustomEvent(NOTIFICATIONS_CHANGED, { detail: { unreadCount } }));

export const getMyNotifications = async (params: { page?: number; limit?: number; unread?: boolean } = {}) =>
  (await axiosInstance.get("/notifications/me", { params })).data.data as NotificationPage;

export const getUnreadCount = async () =>
  (await axiosInstance.get("/notifications/me/unread-count")).data.data.unreadCount as number;

export const markNotificationRead = async (id: string) => {
  const n = (await axiosInstance.patch(`/notifications/me/${id}/read`)).data.data.unreadCount as number;
  announce(n);
  return n;
};

export const markAllNotificationsRead = async () => {
  await axiosInstance.patch("/notifications/me/read-all");
  announce(0);
};

export const deleteNotification = async (id: string) => {
  const n = (await axiosInstance.delete(`/notifications/me/${id}`)).data.data.unreadCount as number;
  announce(n);
  return n;
};

/**
 * Unread count for badges. Loads once, re-checks every 2 minutes while the tab
 * is visible, and updates instantly when the Notifications page changes it.
 */
export const useUnreadNotifications = (enabled = true): number => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      getUnreadCount().then((n) => alive && setCount(n)).catch(() => {});
    };
    const onChange = (e: Event) => setCount((e as CustomEvent).detail?.unreadCount ?? 0);

    refresh();
    const t = window.setInterval(refresh, 2 * 60 * 1000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener(NOTIFICATIONS_CHANGED, onChange);
    return () => {
      alive = false;
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener(NOTIFICATIONS_CHANGED, onChange);
    };
  }, [enabled]);

  return count;
};

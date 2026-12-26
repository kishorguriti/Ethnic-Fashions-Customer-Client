import React, { useCallback, useEffect, useState } from "react";
import { Card, Typography, Button, Segmented, Skeleton, Tooltip, message } from "antd";
import {
  ShoppingOutlined, TagOutlined, UndoOutlined, InfoCircleOutlined,
  BellOutlined, CheckOutlined, DeleteOutlined, RightOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import {
  getMyNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification,
  type CustomerNotification,
} from "../../../services/notificationApi";

const { Title, Text } = Typography;
const PAGE_SIZE = 20;

const ICONS: Record<string, React.ReactNode> = {
  order: <ShoppingOutlined />,
  return: <UndoOutlined />,
  offer: <TagOutlined />,
  info: <InfoCircleOutlined />,
};

/** "Just now", "5 min ago", "3 hours ago", "Yesterday", "12 Dec" */
const timeAgo = (iso: string) => {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} hour${hr > 1 ? "s" : ""} ago`;
  const day = Math.floor(hr / 24);
  if (day === 1) return "Yesterday";
  if (day < 7) return `${day} days ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [items, setItems] = useState<CustomerNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(async (p = 1) => {
    p === 1 ? setLoading(true) : setLoadingMore(true);
    try {
      const res = await getMyNotifications({ page: p, limit: PAGE_SIZE, unread: filter === "unread" || undefined });
      setItems((cur) => (p === 1 ? res.items : [...cur, ...res.items]));
      setUnreadCount(res.unreadCount);
      setPage(res.page);
      setPages(res.pages || 1);
    } catch {
      message.error("Couldn't load notifications. Please try again.");
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filter]);

  useEffect(() => { load(1); }, [load]);

  const open = async (n: CustomerNotification) => {
    if (!n.readAt) {
      setItems((cur) => cur.map((x) => (x._id === n._id ? { ...x, readAt: new Date().toISOString() } : x)));
      markNotificationRead(n._id).then(setUnreadCount).catch(() => {});
    }
    if (!n.link) return;
    if (/^https?:\/\//i.test(n.link)) window.open(n.link, "_blank", "noopener,noreferrer");
    else navigate(n.link);
  };

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setItems((cur) => (filter === "unread" ? [] : cur.map((x) => ({ ...x, readAt: x.readAt ?? now }))));
      setUnreadCount(0);
      message.success("All caught up!");
    } catch {
      message.error("Couldn't update notifications.");
    }
  };

  const remove = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setItems((cur) => cur.filter((x) => x._id !== id));
    deleteNotification(id).then(setUnreadCount).catch(() => message.error("Couldn't delete notification."));
  };

  return (
    <Card className="notifications-card" bordered={false}>
      <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <div>
          <Title level={3} className="section-title m-0">Notifications</Title>
          <Text type="secondary" className="small">
            {unreadCount > 0 ? `${unreadCount} unread` : "You're all caught up"}
          </Text>
        </div>
        <Button type="link" className="mark-read-btn" icon={<CheckOutlined />} disabled={!unreadCount} onClick={markAll}>
          Mark all as read
        </Button>
      </div>

      <Segmented
        className="notif-filter mb-3"
        value={filter}
        onChange={(v) => setFilter(v as "all" | "unread")}
        options={[
          { value: "all", label: "All" },
          { value: "unread", label: `Unread${unreadCount ? ` (${unreadCount})` : ""}` },
        ]}
      />

      {loading ? (
        <Skeleton active avatar paragraph={{ rows: 2 }} />
      ) : items.length === 0 ? (
        <div className="account-empty-state">
          <div className="aes-icon"><BellOutlined /></div>
          <h3 className="aes-title">{filter === "unread" ? "No unread notifications" : "No notifications yet"}</h3>
          <p className="aes-text">
            {filter === "unread"
              ? "You've read everything. New updates will show up here."
              : "We'll let you know here when your order ships, is delivered, or when there's an offer you'll love."}
          </p>
          {filter === "unread" ? (
            <Button size="large" onClick={() => setFilter("all")}>Show all notifications</Button>
          ) : (
            <Button type="primary" size="large" className="aes-primary" onClick={() => navigate("/products")}>
              Start shopping
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="notif-list">
            {items.map((n) => (
              <div
                key={n._id}
                role="button"
                tabIndex={0}
                className={`notification-item ${n.type} ${!n.readAt ? "unread" : ""} ${n.link ? "clickable" : ""}`}
                onClick={() => open(n)}
                onKeyDown={(e) => (e.key === "Enter" ? open(n) : undefined)}
              >
                <div className="d-flex align-items-start gap-3">
                  <div className={`icon-box ${n.type}`}>{ICONS[n.type] ?? ICONS.info}</div>
                  <div className="content-flex flex-grow-1" style={{ minWidth: 0 }}>
                    <div className="d-flex justify-content-between align-items-start gap-2">
                      <Text strong className="notif-title">{n.title}</Text>
                      <div className="d-flex align-items-center gap-1 flex-shrink-0">
                        {!n.readAt && <span className="unread-dot" aria-label="Unread" />}
                        <Tooltip title="Delete">
                          <Button type="text" size="small" className="notif-delete" icon={<DeleteOutlined />} onClick={(e) => remove(e, n._id)} />
                        </Tooltip>
                      </div>
                    </div>
                    {n.message && <Text className="notif-desc d-block">{n.message}</Text>}
                    <div className="d-flex align-items-center justify-content-between mt-1">
                      <Text type="secondary" className="notif-time">{timeAgo(n.createdAt)}</Text>
                      {n.link && <span className="notif-open">View <RightOutlined /></span>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {page < pages && (
            <div className="text-center mt-3">
              <Button loading={loadingMore} onClick={() => load(page + 1)}>Load more</Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
};

export default Notifications;


import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Heart,
  MessageCircle,
  UserPlus,
  CheckCheck,
  LoaderCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import API from "../api/axios";
import "./Notifications.css";

function Notifications({
  token,
  newNotificationEvent,
  onUnreadCountChange,
}) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingId, setMarkingId] = useState(null);

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [notificationResponse, countResponse] =
        await Promise.all([
          API.get("notifications/", { headers }),
          API.get("notifications/unread-count/", { headers }),
        ]);

      const data =
        notificationResponse.data.results ||
        notificationResponse.data;

      const count =
        countResponse.data.unread_notifications_count ?? 0;

      setNotifications(data);
      setUnreadCount(count);
      onUnreadCountChange?.(count);
    } catch (err) {
      console.error("Notification fetch error:", err);
      setError("Unable to load notifications. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchNotifications();
    }
  }, [token, fetchNotifications]);

  // Receive real-time notifications
  useEffect(() => {
    const notification = newNotificationEvent?.notification;

    if (!notification) return;

    setNotifications((previous) => {
      const alreadyExists = previous.some(
        (item) => item.id === notification.id
      );

      if (alreadyExists) {
        return previous;
      }

      return [notification, ...previous];
    });

    setUnreadCount((previous) =>
      previous + (notification.is_read ? 0 : 1)
    );
  }, [newNotificationEvent]);

  const getNotificationInfo = (notification) => {
    const sender =
      notification.sender_username ||
      notification.username ||
      notification.sender?.username ||
      notification.actor?.username ||
      "Someone";

    switch (notification.notification_type) {
      case "follow":
        return {
          icon: UserPlus,
          message: `${sender} started following you.`,
        };

      case "like":
        return {
          icon: Heart,
          message: `${sender} liked your post.`,
        };

      case "comment":
        return {
          icon: MessageCircle,
          message: `${sender} commented on your post.`,
        };

      default:
        return {
          icon: Bell,
          message: `${sender} interacted with you.`,
        };
    }
  };

  const handleMarkRead = async (notification) => {
    if (notification.is_read || markingId === notification.id) {
      return;
    }

    setMarkingId(notification.id);

    try {
      await API.patch(
        `notifications/${notification.id}/read/`,
        {},
        { headers }
      );

      setNotifications((previous) =>
        previous.map((item) =>
          item.id === notification.id
            ? { ...item, is_read: true }
            : item
        )
      );

      setUnreadCount((previous) => {
        const updatedCount = Math.max(0, previous - 1);
        onUnreadCountChange?.(updatedCount);
        return updatedCount;
      });
    } catch (err) {
      console.error("Mark notification read error:", err);
      alert("Could not mark notification as read.");
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    const unread = notifications.filter(
      (notification) => !notification.is_read
    );

    for (const notification of unread) {
      try {
        await API.patch(
          `notifications/${notification.id}/read/`,
          {},
          { headers }
        );

        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id
              ? { ...item, is_read: true }
              : item
          )
        );
      } catch (err) {
        console.error(
          "Could not mark notification as read:",
          notification.id,
          err
        );
      }
    }

    await fetchNotifications();
  };

  return (
    <motion.section
      className="notifications-page"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <div className="notifications-heading">
        <div>
          <span className="notifications-eyebrow">
            <Sparkles size={14} />
            STAY CONNECTED
          </span>

          <h2>Notifications</h2>

          <p>See what's happening in your Vibely community.</p>
        </div>

        <button
          className="notification-refresh"
          onClick={fetchNotifications}
          disabled={loading}
          title="Refresh notifications"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="notification-summary">
        <div>
          <Bell size={22} />
          <span>All notifications</span>
        </div>

        <strong>{notifications.length}</strong>

        <div className="notification-unread">
          {unreadCount} unread
        </div>
      </div>

      <div className="notifications-toolbar">
        <h3>Recent activity</h3>

        {unreadCount > 0 && (
          <button onClick={handleMarkAllRead}>
            <CheckCheck size={16} />
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <div className="notifications-state">
          <LoaderCircle size={30} className="notification-spinner" />
          <p>Loading your notifications...</p>
        </div>
      ) : error ? (
        <div className="notifications-state">
          <p>{error}</p>
          <button onClick={fetchNotifications}>Try again</button>
        </div>
      ) : notifications.length === 0 ? (
        <div className="notifications-empty">
          <div className="notifications-empty-icon">
            <Bell size={32} />
          </div>

          <h3>You're all caught up!</h3>
          <p>
            When someone follows, likes, or comments on your posts,
            you'll see it here.
          </p>
        </div>
      ) : (
        <div className="notifications-list">
          {notifications.map((notification, index) => {
            const { icon: Icon, message } =
              getNotificationInfo(notification);

            return (
              <motion.div
                className={`notification-card ${
                  notification.is_read ? "read" : "unread"
                }`}
                key={notification.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <div className="notification-icon">
                  <Icon size={21} />
                </div>

                <div className="notification-details">
                  <p>{message}</p>

                  <span>
                    {notification.created_at
                      ? new Date(
                          notification.created_at
                        ).toLocaleString()
                      : ""}
                  </span>
                </div>

                {!notification.is_read && (
                  <button
                    className="notification-mark-read"
                    onClick={() => handleMarkRead(notification)}
                    disabled={markingId === notification.id}
                  >
                    {markingId === notification.id ? (
                      <LoaderCircle
                        size={17}
                        className="notification-spinner"
                      />
                    ) : (
                      "Mark read"
                    )}
                  </button>
                )}

                {!notification.is_read && (
                  <span className="notification-unread-dot" />
                )}
              </motion.div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}

export default Notifications;


import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, BellOff, CheckCheck, Trash2 } from 'lucide-react';

import Button from '../../components/ui/Button.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Alert from '../../components/ui/Alert.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import { Loader } from '../../components/ui/Loader.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useApi from '../../hooks/useApi.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import { notificationsApi } from '../../services/api.js';
import { timeAgo } from '../../utils/format.js';

const TYPE_TONE = {
  application_accepted: 'green',
  application_rejected: 'red',
  application_received: 'blue',
  application_withdrawn: 'slate',
  job_match: 'blue',
  message: 'purple',
  review_received: 'amber',
  report_created: 'red',
  verification_request: 'amber',
  verification_update: 'green',
  account_status: 'red',
  job_removed: 'red',
};

export default function Notifications() {
  const { t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle(t('notifications.title'));

  const { data, loading, error, setData, refetch } = useApi(() => notificationsApi.list({ limit: 40 }), []);
  const [busy, setBusy] = useState(false);

  const markAllRead = async () => {
    setBusy(true);
    try {
      await notificationsApi.markAllRead();
      setData((current) => ({
        ...current,
        notifications: current.notifications.map((item) => ({ ...item, isRead: true })),
        unreadCount: 0,
      }));
    } catch (markError) {
      toast.error('Could not mark notifications as read');
    } finally {
      setBusy(false);
    }
  };

  const openNotification = async (notification) => {
    if (!notification.isRead) {
      notificationsApi.markRead(notification.id).catch(() => {});
      setData((current) => ({
        ...current,
        notifications: current.notifications.map((item) =>
          item.id === notification.id ? { ...item, isRead: true } : item
        ),
      }));
    }
    if (notification.link) navigate(notification.link);
  };

  const clearRead = async () => {
    setBusy(true);
    try {
      await notificationsApi.clearRead();
      toast.success('Read notifications cleared');
      refetch();
    } catch (clearError) {
      toast.error('Could not clear notifications');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-heading">
        <div>
          <h1>{t('notifications.title')}</h1>
          <p>{data?.unreadCount > 0 ? `${data.unreadCount} unread` : 'You are all caught up.'}</p>
        </div>
        <div className="heading-actions">
          <Button variant="outline" size="sm" icon={CheckCheck} onClick={markAllRead} loading={busy}>
            {t('common.markAllRead')}
          </Button>
          <Button variant="ghost" size="sm" icon={Trash2} onClick={clearRead} disabled={busy}>
            Clear read
          </Button>
        </div>
      </div>

      {error && (
        <Alert type="error" title={error}>
          <Button size="sm" variant="outline" onClick={refetch}>
            {t('common.retry')}
          </Button>
        </Alert>
      )}

      {loading && <Loader />}

      {!loading && !error && data?.notifications.length === 0 && (
        <EmptyState
          icon={BellOff}
          title={t('notifications.empty')}
          text={t('notifications.emptyText')}
        />
      )}

      {!loading && data?.notifications.length > 0 && (
        <ul className="notification-list card">
          {data.notifications.map((notification) => (
            <li key={notification.id}>
              <button
                type="button"
                className={`notification-item ${notification.isRead ? '' : 'unread'}`}
                onClick={() => openNotification(notification)}
              >
                <span className="notification-icon">
                  <Bell size={18} />
                </span>
                <span className="notification-body">
                  <strong>{notification.title}</strong>
                  <span>{notification.body}</span>
                  <span className="mini-time">{timeAgo(notification.createdAt)}</span>
                </span>
                <Badge tone={`badge-${TYPE_TONE[notification.type] || 'slate'}`}>
                  {notification.type.replace(/_/g, ' ')}
                </Badge>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

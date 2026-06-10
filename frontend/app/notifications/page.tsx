'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DoConnectLayout from '@/components/DoConnectLayout';
import api from '@/lib/api';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const router = useRouter();

  useEffect(() => {
    fetchNotifications();
  }, [filter]);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const response: any = await api.getNotifications({
        limit: 50,
        unreadOnly: filter === 'unread',
      });
      setNotifications(response.notifications || []);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: any) => {
    try {
      if (!notification.isRead) {
        await api.markNotificationRead(notification._id);
        setNotifications(prev =>
          prev.map(n => (n._id === notification._id ? { ...n, isRead: true } : n))
        );
      }
      if (notification.link) {
        router.push(notification.link);
      }
    } catch (error) {
      console.error('Failed to mark as read:', error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.deleteNotification(id);
      setNotifications(prev => prev.filter(n => n._id !== id));
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  };

  const timeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <DoConnectLayout title="Notifications">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-chivo font-bold text-2xl text-[#e8f4fd] mb-2">Notifications</h1>
            <p className="text-[#7aa3c8] text-sm">
              {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button onClick={handleMarkAllRead} className="btn-secondary">
              Mark all as read
            </button>
          )}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 border-b border-[#1e3a5f]">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              filter === 'all'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-4 py-2 text-sm font-medium transition-colors ${
              filter === 'unread'
                ? 'text-[#0ea5e9] border-b-2 border-[#0ea5e9]'
                : 'text-[#7aa3c8] hover:text-[#e8f4fd]'
            }`}
          >
            Unread {unreadCount > 0 && `(${unreadCount})`}
          </button>
        </div>

        {/* Notifications list */}
        <div className="space-y-2">
          {loading ? (
            <div className="card text-center py-12">
              <div className="animate-pulse text-[#7aa3c8]">Loading notifications...</div>
            </div>
          ) : notifications.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-[#7aa3c8]">No notifications yet</p>
            </div>
          ) : (
            notifications.map((notif) => (
              <button
                key={notif._id}
                onClick={() => handleNotificationClick(notif)}
                className={`w-full card hover:border-[#0ea5e9] transition-all text-left ${
                  !notif.isRead ? 'border-l-4 border-l-[#0ea5e9] bg-[rgba(14,165,233,0.05)]' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-chivo font-bold text-[#e8f4fd]">{notif.title}</h3>
                      <span className="text-xs text-[#3d6080] whitespace-nowrap">
                        {timeAgo(notif.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[#7aa3c8] mb-2">{notif.message}</p>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs px-2 py-1 rounded ${
                        notif.type === 'answer' ? 'bg-[rgba(0,217,126,0.1)] text-[#00d97e]' :
                        notif.type === 'like' ? 'bg-[rgba(14,165,233,0.1)] text-[#0ea5e9]' :
                        notif.type === 'comment' ? 'bg-[rgba(122,163,200,0.1)] text-[#7aa3c8]' :
                        notif.type === 'approval' ? 'bg-[rgba(245,158,11,0.1)] text-[#f59e0b]' :
                        'bg-[rgba(122,163,200,0.1)] text-[#7aa3c8]'
                      }`}>
                        {notif.type}
                      </span>
                      {!notif.isRead && (
                        <span className="text-xs text-[#0ea5e9]">• Unread</span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={(e) => handleDelete(notif._id, e)}
                    className="p-2 text-[#7aa3c8] hover:text-[#f03e3e] transition-colors"
                    title="Delete"
                  >
                    <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                    </svg>
                  </button>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </DoConnectLayout>
  );
}

'use client';
import React, { useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import api from '@/lib/api';
import NotificationBell from './NotificationBell';
import { getAssetUrl } from '@/lib/utils';

// ─── Icons ──────────────────────────────────────────────────────────────────
const Icon = ({ d, size = 20, className = '' }: { d: string; size?: number; className?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d={d} />
  </svg>
);

const ICONS = {
  dashboard:   'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z M9 22V12h6v10',
  questions:   'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
  chat:        'M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z',
  users:       'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2 M9 11a4 4 0 100-8 4 4 0 000 8z M23 21v-2a4 4 0 00-3-3.87 M16 3.13a4 4 0 010 7.75',
  profile:     'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  admin:       'M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z',
  logout:      'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4 M16 17l5-5-5-5 M21 12H9',
  menu:        'M3 12h18 M3 6h18 M3 18h18',
  plus:        'M12 5v14m-7-7h14',
  search:      'M11 19a8 8 0 100-16 8 8 0 000 16z M21 21l-4.35-4.35',
};

const USER_NAV_ITEMS = [
  { icon: 'dashboard',  label: 'Dashboard',   path: '/dashboard' },
  { icon: 'questions',  label: 'Questions',   path: '/questions' },
  { icon: 'users',      label: 'Users',       path: '/users' },
  { icon: 'chat',       label: 'Chat',        path: '/chat' },
  { icon: 'profile',    label: 'Profile',     path: '/profile' },
];

const ADMIN_NAV_ITEMS = [
  { icon: 'admin',      label: 'Admin',       path: '/admin' },
  ...USER_NAV_ITEMS,
];

const MIN_W = 60, COLLAPSED_W = 64, DEFAULT_W = 220, MAX_W = 280;

interface DoConnectLayoutProps {
  children: ReactNode;
  title?: string;
}

export default function DoConnectLayout({ children, title = 'Dashboard' }: DoConnectLayoutProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<{ username: string; role: string; avatar?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(DEFAULT_W);
  const [isHidden, setIsHidden] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Persist sidebar
  useEffect(() => {
    const w = localStorage.getItem('dc_sidebar_w');
    const h = localStorage.getItem('dc_sidebar_h');
    if (w) setSidebarWidth(parseInt(w));
    if (h === 'true') setIsHidden(true);
  }, []);

  useEffect(() => {
    if (!isResizing) {
      localStorage.setItem('dc_sidebar_w', String(sidebarWidth));
      localStorage.setItem('dc_sidebar_h', String(isHidden));
    }
  }, [sidebarWidth, isHidden, isResizing]);

  // Resize handlers
  const startResize = useCallback((e: React.MouseEvent) => { e.preventDefault(); setIsResizing(true); }, []);
  const stopResize = useCallback(() => setIsResizing(false), []);
  const doResize = useCallback((e: MouseEvent) => {
    if (!isResizing) return;
    if (e.clientX < MIN_W) { setIsHidden(true); setSidebarWidth(COLLAPSED_W); }
    else { setIsHidden(false); setSidebarWidth(Math.min(MAX_W, Math.max(COLLAPSED_W, e.clientX))); }
  }, [isResizing]);

  useEffect(() => {
    window.addEventListener('mousemove', doResize);
    window.addEventListener('mouseup', stopResize);
    return () => { window.removeEventListener('mousemove', doResize); window.removeEventListener('mouseup', stopResize); };
  }, [doResize, stopResize]);

  // Auth check
  useEffect(() => {
    (async () => {
      try {
        const me: any = await api.getMe();
        setUser(me.data);
      } catch {
        router.replace('/');
      } finally {
        setLoading(false);
      }
    })();
  }, [router]);

  const handleLogout = async () => { 
    try {
      await api.logout();
    } catch {}
    router.push('/'); 
  };

  if (loading) return (
    <div className="min-h-screen bg-[#060d1a] flex items-center justify-center">
      <div className="text-center space-y-3">
        <Icon d={ICONS.questions} size={40} className="text-[#0ea5e9] animate-pulse mx-auto" />
        <p className="font-mono text-xs text-[#3d6080] tracking-widest animate-pulse">LOADING DOCONNECT...</p>
      </div>
    </div>
  );

  const collapsed = sidebarWidth < 150;
  const showLabels = sidebarWidth >= 150 && !isHidden;
  const navItems = user?.role === 'Admin' ? ADMIN_NAV_ITEMS : USER_NAV_ITEMS;

  return (
    <div className="min-h-screen bg-[#060d1a] flex grid-bg">
      {/* ── Sidebar ─────────────────────────────────────── */}
      <aside
        ref={sidebarRef}
        className={`bg-[#040c17] border-r border-[#1e3a5f] h-screen sticky top-0 flex flex-col z-50
          ${isResizing ? '' : 'transition-all duration-200'}
          ${isHidden ? 'w-0 overflow-hidden border-0' : ''}`}
        style={{ width: isHidden ? 0 : sidebarWidth }}
      >
        {/* Brand */}
        <div className={`p-4 border-b border-[#1e3a5f] flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
          <div className="w-8 h-8 bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] rounded-sm flex items-center justify-center flex-shrink-0">
            <Icon d={ICONS.questions} size={16} className="text-white" />
          </div>
          {showLabels && (
            <div>
              <h1 className="font-chivo font-bold text-sm uppercase tracking-widest text-[#e8f4fd] whitespace-nowrap">DoConnect</h1>
              <p className="text-[0.6rem] font-mono text-[#3d6080] mt-0.5">Q&A Platform</p>
            </div>
          )}
        </div>

        {/* Role badge */}
        {showLabels && user && (
          <div className="px-4 py-2 border-b border-[#1e3a5f]">
            <div className={`flex items-center gap-2 px-3 py-1 rounded-sm text-xs font-mono font-bold uppercase tracking-widest border
              ${user.role === 'Admin' 
                ? 'text-[#f59e0b] bg-[rgba(245,158,11,0.1)] border-[rgba(245,158,11,0.3)]'
                : 'text-[#0ea5e9] bg-[rgba(14,165,233,0.1)] border-[rgba(14,165,233,0.3)]'
              }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${user.role === 'Admin' ? 'bg-[#f59e0b]' : 'bg-[#0ea5e9]'}`} />
              {user.role}
            </div>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 p-2 overflow-y-auto overflow-x-hidden">
          <ul className="space-y-0.5">
            {navItems.map(item => {
              const active = pathname.startsWith(item.path);
              return (
                <li key={item.path}>
                  <button
                    onClick={() => router.push(item.path)}
                    title={collapsed ? item.label : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-sm text-sm font-medium transition-all duration-150
                      ${collapsed ? 'justify-center' : ''}
                      ${active
                        ? 'text-[#0ea5e9] bg-[rgba(14,165,233,0.1)] border-l-2 border-[#0ea5e9]'
                        : 'text-[#7aa3c8] hover:text-[#e8f4fd] hover:bg-[rgba(14,165,233,0.05)]'
                      }`}
                  >
                    <Icon d={ICONS[item.icon as keyof typeof ICONS]} size={18} className="flex-shrink-0" />
                    {showLabels && <span className="truncate text-xs tracking-wide">{item.label}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Logout */}
        <div className="p-2 border-t border-[#1e3a5f]">
          <button
            onClick={handleLogout}
            title={collapsed ? 'Sign Out' : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 text-[#7aa3c8] hover:text-[#f03e3e] hover:bg-[rgba(240,62,62,0.05)] rounded-sm transition-all text-xs font-medium ${collapsed ? 'justify-center' : ''}`}
          >
            <Icon d={ICONS.logout} size={18} className="flex-shrink-0" />
            {showLabels && 'Sign Out'}
          </button>
        </div>

        {/* Resize handle */}
        <div
          className="absolute right-0 top-0 h-full w-1 cursor-ew-resize hover:bg-[#0ea5e9]/40 active:bg-[#0ea5e9] transition-colors z-50"
          onMouseDown={startResize}
          style={{ transform: 'translateX(50%)' }}
        />
      </aside>

      {/* ── Main content ──────────────────────────────────── */}
      <main className="flex-1 overflow-auto relative z-10 flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-40 backdrop-blur-md bg-[#060d1a]/80 border-b border-[#1e3a5f]">
          <div className="flex items-center justify-between px-6 py-3">
            <div className="flex items-center gap-4">
              {isHidden && (
                <button
                  onClick={() => { setIsHidden(false); setSidebarWidth(DEFAULT_W); }}
                  className="p-1.5 text-[#7aa3c8] hover:text-[#e8f4fd] hover:bg-[rgba(14,165,233,0.1)] rounded transition-colors"
                >
                  <Icon d={ICONS.menu} size={20} />
                </button>
              )}
              <div>
                <h2 className="font-chivo font-bold text-lg uppercase tracking-wider">{title}</h2>
                <p className="text-[0.65rem] font-mono text-[#3d6080] mt-0.5">Question & Answer Platform</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              {/* Notifications */}
              <NotificationBell />
              
              {/* User avatar */}
              {user?.avatar ? (
                <img 
                  src={getAssetUrl(user.avatar) || ''} 
                  alt={user.username}
                  className="w-8 h-8 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-[#0ea5e9] transition-all"
                  onClick={() => router.push('/profile')}
                  title="Go to profile"
                />
              ) : (
                <div 
                  className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0ea5e9] to-[#00d97e] flex items-center justify-center text-white font-bold text-xs cursor-pointer hover:ring-2 hover:ring-[#0ea5e9] transition-all"
                  onClick={() => router.push('/profile')}
                  title="Go to profile"
                >
                  {user?.username?.charAt(0).toUpperCase() || 'U'}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 p-6 animate-fadeIn">
          {children}
        </div>
      </main>

      {isResizing && <div className="fixed inset-0 z-[100] cursor-ew-resize" />}
    </div>
  );
}

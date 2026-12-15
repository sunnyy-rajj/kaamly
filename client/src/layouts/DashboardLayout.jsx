import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BellRing,
  Bookmark,
  Briefcase,
  ClipboardList,
  FileText,
  Flag,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PlusCircle,
  Search,
  ShieldCheck,
  User,
  Users,
  Building2,
  Menu,
  X,
} from 'lucide-react';

import Logo from '../components/Logo.jsx';
import Avatar from '../components/ui/Avatar.jsx';
import Button from '../components/ui/Button.jsx';
import LanguageSwitcher from '../components/LanguageSwitcher.jsx';
import { useAuth, ROLE_HOME } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import useUnreadNotifications from '../hooks/useUnreadNotifications.js';

const NAV_BY_ROLE = {
  worker: [
    { to: '/worker/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/jobs', labelKey: 'nav.findJobs', icon: Search },
    { to: '/worker/applications', labelKey: 'nav.applications', icon: ClipboardList },
    { to: '/worker/saved', labelKey: 'nav.savedJobs', icon: Bookmark },
    { to: '/worker/messages', labelKey: 'nav.messages', icon: MessageSquare },
    { to: '/worker/profile', labelKey: 'nav.profile', icon: User },
  ],
  employer: [
    { to: '/employer/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/employer/jobs', labelKey: 'nav.manageJobs', icon: Briefcase },
    { to: '/employer/jobs/new', labelKey: 'nav.postJob', icon: PlusCircle },
    { to: '/employer/messages', labelKey: 'nav.messages', icon: MessageSquare },
    { to: '/employer/workers', labelKey: 'nav.workers', icon: Users },
    { to: '/employer/profile', labelKey: 'nav.profile', icon: Building2 },
  ],
  admin: [
    { to: '/admin/dashboard', labelKey: 'nav.dashboard', icon: LayoutDashboard },
    { to: '/admin/workers', labelKey: 'admin.manageWorkers', icon: Users },
    { to: '/admin/employers', labelKey: 'admin.manageEmployers', icon: Building2 },
    { to: '/admin/jobs', labelKey: 'admin.manageJobs', icon: Briefcase },
    { to: '/admin/applications', labelKey: 'admin.manageApplications', icon: FileText },
    { to: '/admin/reports', labelKey: 'admin.manageReports', icon: Flag },
  ],
};

const ROLE_LABEL = {
  worker: 'Worker',
  employer: 'Employer',
  admin: 'Administrator',
};

export default function DashboardLayout() {
  const { user, role, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { count } = useUnreadNotifications();

  const links = NAV_BY_ROLE[role] || [];
  const activeLink = links.find((link) => location.pathname.startsWith(link.to));

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const commonLink = { to: '/notifications', labelKey: 'nav.notifications', icon: BellRing };

  return (
    <div className={`dashboard-shell ${sidebarOpen ? 'sidebar-open' : ''}`}>
      <aside className="sidebar" aria-label="Dashboard navigation">
        <div className="sidebar-brand">
          <Logo to={ROLE_HOME[role] || '/'} />
          <button
            type="button"
            className="icon-btn sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-user">
          <Avatar src={user?.avatarUrl} name={user?.fullName} size="md" />
          <div>
            <strong>{user?.fullName}</strong>
            <span>{ROLE_LABEL[role]}</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to.endsWith('dashboard')}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <link.icon size={19} aria-hidden="true" />
              <span>{t(link.labelKey)}</span>
            </NavLink>
          ))}

          <NavLink
            to={commonLink.to}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            onClick={() => setSidebarOpen(false)}
          >
            <BellRing size={19} aria-hidden="true" />
            <span>{t(commonLink.labelKey)}</span>
            {count > 0 && <span className="sidebar-badge">{count}</span>}
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {role === 'admin' && (
            <p className="sidebar-note">
              <ShieldCheck size={15} /> Moderator access
            </p>
          )}
          <LanguageSwitcher />
          <button type="button" className="sidebar-link sidebar-logout" onClick={handleLogout}>
            <LogOut size={19} aria-hidden="true" />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>

      <div
        className="sidebar-overlay"
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            type="button"
            className="icon-btn sidebar-toggle"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>
          <span className="topbar-title">{activeLink ? t(activeLink.labelKey) : t('nav.dashboard')}</span>

          <div className="topbar-actions">
            {role === 'employer' && (
              <Button to="/employer/jobs/new" size="sm" icon={PlusCircle} className="topbar-post">
                {t('nav.postJob')}
              </Button>
            )}
            {role === 'worker' && (
              <Button to="/jobs" size="sm" icon={Search} variant="outline">
                {t('nav.findJobs')}
              </Button>
            )}
            <NavLink to="/notifications" className="icon-btn notification-btn" aria-label={t('nav.notifications')}>
              <Bell size={20} />
              {count > 0 && <span className="badge-dot">{count > 9 ? '9+' : count}</span>}
            </NavLink>
          </div>
        </header>

        <div className="dashboard-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}

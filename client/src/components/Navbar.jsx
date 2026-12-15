import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, LayoutDashboard, LogOut, Menu, Plus, X, User } from 'lucide-react';

import Logo from './Logo.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import Button from './ui/Button.jsx';
import Avatar from './ui/Avatar.jsx';
import { useAuth, ROLE_HOME } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import useUnreadNotifications from '../hooks/useUnreadNotifications.js';

const PUBLIC_LINKS = [
  { to: '/', labelKey: 'nav.home', end: true },
  { to: '/jobs', labelKey: 'nav.findJobs' },
  { to: '/about', labelKey: 'nav.about' },
  { to: '/contact', labelKey: 'nav.contact' },
];

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const { count } = useUnreadNotifications();

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Logo />

        <nav className={`nav-links ${menuOpen ? 'open' : ''}`} aria-label="Main navigation">
          {PUBLIC_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              onClick={closeMenu}
            >
              {t(link.labelKey)}
            </NavLink>
          ))}

          <div className="nav-mobile-only">
            <LanguageSwitcher />
            {isAuthenticated ? (
              <>
                <Link to={ROLE_HOME[user.role]} className="nav-link" onClick={closeMenu}>
                  {t('nav.dashboard')}
                </Link>
                <button type="button" className="nav-link nav-link-button" onClick={handleLogout}>
                  {t('nav.logout')}
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="nav-link" onClick={closeMenu}>
                  {t('nav.login')}
                </Link>
                <Link to="/register" className="nav-link" onClick={closeMenu}>
                  {t('nav.register')}
                </Link>
              </>
            )}
          </div>
        </nav>

        <div className="nav-actions">
          <div className="nav-desktop-only">
            <LanguageSwitcher compact />
          </div>

          {isAuthenticated ? (
            <>
              <Link
                to="/notifications"
                className="icon-btn notification-btn"
                aria-label={t('nav.notifications')}
              >
                <Bell size={20} />
                {count > 0 && <span className="badge-dot">{count > 9 ? '9+' : count}</span>}
              </Link>

              {user.role === 'employer' && (
                <Button to="/employer/jobs/new" size="sm" icon={Plus} className="nav-desktop-only">
                  {t('nav.postJob')}
                </Button>
              )}

              <Link to={ROLE_HOME[user.role]} className="nav-user" title={user.fullName}>
                <Avatar src={user.avatarUrl} name={user.fullName} size="sm" />
                <span className="nav-user-name">{user.fullName.split(' ')[0]}</span>
              </Link>

              <button
                type="button"
                className="icon-btn nav-desktop-only"
                onClick={handleLogout}
                aria-label={t('nav.logout')}
                title={t('nav.logout')}
              >
                <LogOut size={19} />
              </button>
            </>
          ) : (
            <div className="nav-auth-buttons">
              <Button to="/login" variant="ghost" size="sm" className="nav-desktop-only">
                {t('nav.login')}
              </Button>
              <Button to="/register" size="sm" icon={User}>
                {t('nav.register')}
              </Button>
            </div>
          )}

          <button
            type="button"
            className="icon-btn nav-toggle"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {isAuthenticated && (
        <Link to={ROLE_HOME[user.role]} className="sr-only">
          <LayoutDashboard /> {t('nav.dashboard')}
        </Link>
      )}
    </header>
  );
}

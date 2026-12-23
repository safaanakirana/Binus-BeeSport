import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell, BookOpenCheck, Building2, CalendarDays, ChartColumn, Globe, LayoutGrid, List, LogOut, Search, UserRound, UsersRound,
} from 'lucide-react';
import type { Role } from '../lib/types';
import { currentUser, logout, useDB } from '../lib/store';
import { useI18n, type StringKey } from '../lib/i18n';
import { Avatar, Logo, roleLabel } from './ui';

interface NavItem {
  to: string;
  label: StringKey;
  short?: StringKey;
  icon: ReactNode;
  end?: boolean;
  badge?: boolean;
}

export const homeFor: Record<Role, string> = { member: '/app', admin: '/admin', manager: '/manager' };

function navFor(role: Role): NavItem[] {
  if (role === 'member')
    return [
      { to: '/app', label: 'nav.dashboard', short: 'nav.home', icon: <LayoutGrid />, end: true },
      { to: '/app/availability', label: 'nav.availability', short: 'nav.book', icon: <CalendarDays /> },
      { to: '/app/bookings', label: 'nav.myBookings', short: 'nav.bookings', icon: <List /> },
      { to: '/app/notifications', label: 'nav.notifications', short: 'nav.inbox', icon: <Bell />, badge: true },
      { to: '/app/profile', label: 'nav.profile', icon: <UserRound /> },
    ];
  if (role === 'admin')
    return [
      { to: '/admin', label: 'nav.dashboard', short: 'nav.home', icon: <LayoutGrid />, end: true },
      { to: '/admin/users', label: 'nav.users', short: 'nav.usersShort', icon: <UsersRound /> },
      { to: '/admin/facility', label: 'nav.facility', short: 'nav.schedule', icon: <Building2 /> },
      { to: '/admin/records', label: 'nav.records', short: 'nav.bookings', icon: <BookOpenCheck /> },
      { to: '/admin/notifications', label: 'nav.notifications', short: 'nav.inbox', icon: <Bell />, badge: true },
    ];
  return [
    { to: '/manager', label: 'nav.reports', icon: <ChartColumn />, end: true },
    { to: '/manager/notifications', label: 'nav.notifications', short: 'nav.inbox', icon: <Bell />, badge: true },
    { to: '/manager/profile', label: 'nav.profile', icon: <UserRound /> },
  ];
}

export function useUnread() {
  return useDB((db) => db.notifications.filter((n) => n.userId === db.sessionUserId && !n.read).length);
}

export function useMe() {
  const me = useDB(currentUser);
  if (!me) throw new Error('No session');
  return me;
}

/** Guards a role area and renders the shell around it */
export function Shell({ role }: { role: Role }) {
  const me = useDB(currentUser);
  const { t } = useI18n();
  const unread = useUnread();
  const navigate = useNavigate();
  const loc = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  if (!me) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (me.role !== role) return <Navigate to={homeFor[me.role]} replace />;

  const items = navFor(role);
  const doLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        {t('common.skip')}
      </a>
      <aside className="sidebar" aria-label={t('nav.main')}>
        <Link to={homeFor[role]} className="sidebar-logo" aria-label="BeeSport home">
          <Logo />
        </Link>
        <p className="nav-label">{t('nav.main')}</p>
        <nav className="nav">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end}>
              {i.icon}
              <span>{t(i.label)}</span>
              {i.badge && unread > 0 && <span className="nav-count">{unread}</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="person">
            <Avatar user={me} me={me.role === 'member'} />
            <div style={{ minWidth: 0 }}>
              <div className="person-name">{me.name}</div>
              <div className="person-sub">{roleLabel(me, t)}</div>
            </div>
          </div>
          <button type="button" className="icon-btn logout-btn" onClick={doLogout} aria-label={t('common.logout')} title={t('common.logout')}>
            <LogOut />
          </button>
        </div>
      </aside>

      <div className="main">
        <Outlet />
      </div>

      <nav className="bottomnav" aria-label={t('nav.main')}>
        {items.map((i) => (
          <NavLink key={i.to} to={i.to} end={i.end}>
            {i.icon}
            <span>{t(i.short ?? i.label)}</span>
            {i.badge && unread > 0 && <span className="badge-dot" aria-label={t('notif.unreadCount', { n: unread })} />}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export function LangSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="lang">
      <Globe aria-hidden="true" />
      <div className="lang-switch" role="group" aria-label={t('common.language')}>
        <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>
          EN
        </button>
        <button type="button" aria-pressed={lang === 'id'} onClick={() => setLang('id')}>
          ID
        </button>
      </div>
    </div>
  );
}

/** Page frame: sticky top bar with title, search, language and inbox */
export function Page({
  title, crumbs, children, search, narrow,
}: {
  title: string;
  crumbs?: { label: string; to?: string }[];
  children: ReactNode;
  search?: { placeholder: string; to: string };
  narrow?: boolean;
}) {
  const me = useMe();
  const unread = useUnread();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const inbox = `${homeFor[me.role]}/notifications`;

  useEffect(() => {
    document.title = `${title} · BeeSport`;
  }, [title]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (search) navigate(`${search.to}?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <>
      <header className="topbar">
        <div className="topbar-title">
          {crumbs && (
            <div className="crumbs">
              {crumbs.map((c, i) => (
                <span key={i}>
                  {c.to ? <Link to={c.to}>{c.label}</Link> : c.label}
                  {i < crumbs.length - 1 && ' /'}
                </span>
              ))}
            </div>
          )}
          <h1 className="page-title">{title}</h1>
        </div>
        {search && (
          <form className="topbar-search input-icon" role="search" onSubmit={submit}>
            <Search aria-hidden="true" />
            <input
              className="input"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={search.placeholder}
              aria-label={search.placeholder}
            />
          </form>
        )}
        <LangSwitch />
        <Link to={inbox} className="icon-btn desktop-only" aria-label={t('nav.notifications')}>
          <Bell />
          {unread > 0 && <span className="dot" />}
        </Link>
      </header>
      <main id="main" className={`page${narrow ? ' page-narrow' : ''}`} tabIndex={-1}>
        {children}
      </main>
    </>
  );
}

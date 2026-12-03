import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Books,
  CaretRight,
  ChartLineUp,
  Compass,
  CreditCard,
  Gear,
  List,
  MagnifyingGlass,
  Moon,
  PenNib,
  RssSimple,
  SquaresFour,
  Stack,
  Sun,
  Translate,
  Users,
  Wallet,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Avatar, Badge, IconButton, NavItem, buttonStyles } from './ui'

function Brand({ studio = false }: { studio?: boolean }) {
  const { t } = useI18n()
  return (
    <div className="brand">
      <Link to={studio ? '/studio' : '/'} className="brand__link" aria-label={t('app.name')}>
        <span className="brand__mark">f</span>
        <span className="brand__name">{t('app.name')}</span>
      </Link>
      {studio ? <span className="brand__workspace">{t('nav.studio')}</span> : null}
    </div>
  )
}

function UtilityActions({ notifications = false, onNavigate }: { notifications?: boolean; onNavigate?: () => void }) {
  const { db, currentUser, setLocale, setTheme } = useAppStore()
  const { t, locale } = useI18n()
  const unreadCount = db.notifications.filter((notification) => notification.userId === currentUser.id && !notification.read).length
  const effectiveDark = db.preferences.theme === 'dark' ||
    (db.preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <div className="topbar__actions">
      <IconButton
        label={t('settings.language')}
        onClick={() => setLocale(locale === 'en' ? 'zh' : 'en')}
        className="utility-button"
      >
        <Translate size={19} />
      </IconButton>
      <IconButton
        label={t('settings.theme')}
        onClick={() => setTheme(effectiveDark ? 'light' : 'dark')}
        className="utility-button"
      >
        {effectiveDark ? <Sun size={19} /> : <Moon size={19} />}
      </IconButton>
      {notifications ? (
        <Link
          to="/notifications"
          className="topbar__notification"
          aria-label={t('nav.notifications')}
          title={t('nav.notifications')}
          onClick={onNavigate}
        >
          <Bell size={20} />
          {unreadCount > 0 ? <span className="notification-dot">{unreadCount > 9 ? '9+' : unreadCount}</span> : null}
        </Link>
      ) : null}
      <Link to="/settings" className="topbar__avatar" aria-label={t('nav.settings')} title={currentUser.name} onClick={onNavigate}>
        <Avatar src={currentUser.avatar} name={currentUser.name} size="sm" />
      </Link>
    </div>
  )
}

const readerNav = [
  { to: '/', labelKey: 'nav.discover', icon: (active: boolean) => <Compass size={20} weight={active ? 'fill' : 'regular'} /> },
  { to: '/following', labelKey: 'nav.following', icon: (active: boolean) => <RssSimple size={20} weight={active ? 'fill' : 'regular'} /> },
  { to: '/search', labelKey: 'nav.search', icon: (active: boolean) => <MagnifyingGlass size={20} weight={active ? 'bold' : 'regular'} /> },
  { to: '/subscriptions', labelKey: 'nav.subscriptions', icon: (active: boolean) => <Books size={20} weight={active ? 'fill' : 'regular'} /> },
  { to: '/notifications', labelKey: 'nav.notifications', icon: (active: boolean) => <Bell size={20} weight={active ? 'fill' : 'regular'} /> },
]

const studioNav = [
  { to: '/studio', labelKey: 'nav.studioOverview', icon: (active: boolean) => <SquaresFour size={20} weight={active ? 'fill' : 'regular'} />, end: true },
  { to: '/studio/repositories', labelKey: 'nav.repositories', icon: (active: boolean) => <Stack size={20} weight={active ? 'fill' : 'regular'} /> },
  { to: '/studio/subscribers', labelKey: 'nav.subscribers', icon: (active: boolean) => <Users size={20} weight={active ? 'fill' : 'regular'} /> },
  { to: '/studio/earnings', labelKey: 'nav.earnings', icon: (active: boolean) => <Wallet size={20} weight={active ? 'fill' : 'regular'} /> },
  { to: '/studio/payments', labelKey: 'nav.paymentSettings', icon: (active: boolean) => <CreditCard size={20} weight={active ? 'fill' : 'regular'} /> },
]

function ReaderSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { db, currentUser } = useAppStore()
  const { t } = useI18n()
  const unreadCount = db.notifications.filter((notification) => notification.userId === currentUser.id && !notification.read).length
  return (
    <aside className="sidebar sidebar--reader">
      <div className="sidebar__top">
        <Brand />
        <div className="workspace-label">{t('nav.reader')}</div>
      </div>
      <nav className="side-nav" aria-label={t('nav.readerSpace')}>
        {readerNav.map((item) => (
          <NavItem
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            label={t(item.labelKey)}
            icon={item.icon}
            badge={item.to === '/notifications' && unreadCount > 0 ? (unreadCount > 9 ? '9+' : unreadCount) : undefined}
            onClick={onNavigate}
          />
        ))}
      </nav>
      <div className="sidebar__studio-card">
        <div className="sidebar__studio-icon">
          <PenNib size={19} />
        </div>
        <div>
          <span>{t('nav.creatorStudio')}</span>
        </div>
        <Link to="/studio" className="sidebar__studio-link" aria-label={t('nav.creatorStudio')} onClick={onNavigate}>
          <CaretRight size={16} />
        </Link>
      </div>
      <div className="sidebar__bottom">
        <Link to="/settings" className="side-nav__footer-link" onClick={onNavigate}>
          <Gear size={18} />
          <span>{t('nav.settings')}</span>
        </Link>
        <Link to="/settings" className="sidebar__user" onClick={onNavigate}>
          <Avatar src={currentUser.avatar} name={currentUser.name} size="sm" />
          <span className="sidebar__user-copy">
            <strong>{currentUser.name}</strong>
            <small>@{currentUser.username}</small>
          </span>
        </Link>
      </div>
    </aside>
  )
}

function StudioSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { currentUser, repositoriesOwnedByCurrentUser } = useAppStore()
  const { t } = useI18n()
  return (
    <aside className="sidebar sidebar--studio">
      <div className="sidebar__top">
        <Brand studio />
        <div className="workspace-label">{t('nav.workspace')}</div>
      </div>
      <nav className="side-nav" aria-label={t('nav.creatorStudio')}>
        {studioNav.map((item) => (
          <NavItem
            key={item.to}
            to={item.to}
            end={item.end}
            label={t(item.labelKey)}
            icon={item.icon}
            onClick={onNavigate}
          />
        ))}
      </nav>
      <div className="sidebar__repo-list">
        <span className="sidebar__section-label">{t('nav.yourRepositories')}</span>
        {repositoriesOwnedByCurrentUser.map((repository) => (
          <Link
            key={repository.id}
            to={`/studio/repositories/${repository.slug}`}
            className="sidebar__repo-link"
            onClick={onNavigate}
          >
            <img src={repository.avatar} alt="" />
            <span>{repository.name}</span>
            <i className={`status-dot status-dot--${repository.status}`} />
          </Link>
        ))}
      </div>
      <div className="sidebar__bottom sidebar__bottom--studio">
        <Link to="/" className="side-nav__footer-link" onClick={onNavigate}>
          <Compass size={18} />
          <span>{t('nav.backToReader')}</span>
        </Link>
        <Link to="/studio/payments" className="side-nav__footer-link" onClick={onNavigate}>
          <Gear size={18} />
          <span>{t('nav.paymentSettings')}</span>
        </Link>
        <Link to="/" className="sidebar__user" onClick={onNavigate}>
          <Avatar src={currentUser.avatar} name={currentUser.name} size="sm" />
          <span className="sidebar__user-copy">
            <strong>{currentUser.name}</strong>
            <small>{t('nav.exitStudio')}</small>
          </span>
        </Link>
      </div>
    </aside>
  )
}

function GlobalSearchBar() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const [value, setValue] = useState('')
  useEffect(() => {
    if (location.pathname === '/search') {
      const query = new URLSearchParams(location.search).get('q') ?? ''
      setValue(query)
    }
  }, [location.pathname, location.search])
  const onSubmit = (event: FormEvent) => {
    event.preventDefault()
    const query = value.trim()
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search')
  }
  return (
    <form className="topbar-search" onSubmit={onSubmit} role="search">
      <MagnifyingGlass size={16} />
      <input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t('nav.quickSearch')}
        aria-label={t('nav.quickSearch')}
      />
      <kbd>/</kbd>
    </form>
  )
}

function ReaderTopbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useI18n()
  const location = useLocation()
  const sectionMap: Array<[RegExp, string]> = [
    [/^\/following/, 'nav.following'],
    [/^\/search/, 'nav.search'],
    [/^\/subscriptions/, 'nav.subscriptions'],
    [/^\/notifications/, 'nav.notifications'],
    [/^\/settings/, 'nav.settings'],
    [/^\/publishers/, 'nav.reader'],
    [/^\/r\//, 'nav.reader'],
    [/^\//, 'nav.discover'],
  ]
  const labelKey = sectionMap.find(([pattern]) => pattern.test(location.pathname))?.[1] ?? 'nav.reader'
  return (
    <header className="topbar">
      <div className="topbar__left">
        <button className="mobile-menu-button" onClick={onOpenMenu} aria-label={t('nav.openMenu')}>
          <List size={21} />
        </button>
        <Link to="/" className="topbar__mobile-brand" aria-label={t('app.name')}>
          <span className="brand__mark">f</span>
        </Link>
        <span className="topbar__context">{t(labelKey)}</span>
      </div>
      <GlobalSearchBar />
      <UtilityActions notifications />
    </header>
  )
}

function StudioTopbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useI18n()
  const { db, currentUser, switchCurrentUser } = useAppStore()
  const navigate = useNavigate()
  const demoAccounts = db.users.filter((user) => user.role === 'creator' || user.role === 'publisher')
  return (
    <header className="topbar topbar--studio">
      <div className="topbar__left">
        <button className="mobile-menu-button" onClick={onOpenMenu} aria-label={t('nav.openMenu')}>
          <List size={21} />
        </button>
        <Link to="/studio" className="topbar__mobile-brand" aria-label={t('app.name')}>
          <span className="brand__mark">f</span>
        </Link>
        <div className="topbar__studio-context">
          <span>{t('studio.dashboard')}</span>
          <Badge variant="accent">{t('common.developmentPreview')}</Badge>
        </div>
        <label className="studio-account-switcher" title={t('demo.switchHint')}>
          <span>{t('demo.publisher')}</span>
          <select
            value={currentUser.id}
            onChange={(event) => {
              switchCurrentUser(event.target.value)
              navigate('/studio')
            }}
            aria-label={t('demo.switchAccount')}
          >
            {demoAccounts.map((user) => (
              <option key={user.id} value={user.id}>{user.name}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="topbar__right">
        <Link to="/" className="button button--ghost button--sm topbar__reader-link">
          {t('nav.backToReader')}
        </Link>
        <UtilityActions />
      </div>
    </header>
  )
}

function MobileBottomNav() {
  const { db, currentUser } = useAppStore()
  const { t } = useI18n()
  const unreadCount = db.notifications.filter((notification) => notification.userId === currentUser.id && !notification.read).length
  return (
    <nav className="mobile-bottom-nav" aria-label={t('nav.readerSpace')}>
      {readerNav.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) => `mobile-bottom-nav__item ${isActive ? 'mobile-bottom-nav__item--active' : ''}`}
        >
          {item.icon(false)}
          <span>{t(item.labelKey)}</span>
          {item.to === '/notifications' && unreadCount > 0 ? <i className="mobile-nav-dot" /> : null}
        </NavLink>
      ))}
    </nav>
  )
}

export function ReaderLayout() {
  const { t } = useI18n()
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])
  return (
    <div className="app-shell">
      <div className={`sidebar-wrap ${menuOpen ? 'sidebar-wrap--open' : ''}`}>
        <ReaderSidebar onNavigate={() => setMenuOpen(false)} />
      </div>
      <div className="app-main">
        <ReaderTopbar onOpenMenu={() => setMenuOpen(true)} />
        <main className="page">
          <Outlet />
        </main>
      </div>
      <MobileBottomNav />
      {menuOpen ? (
        <button
          type="button"
          className="mobile-scrim"
          aria-label={t('nav.closeMenu')}
          onClick={() => setMenuOpen(false)}
        />
      ) : null}
    </div>
  )
}

export function StudioLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  const { t } = useI18n()
  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])
  return (
    <div className="app-shell app-shell--studio">
      <div className={`sidebar-wrap ${menuOpen ? 'sidebar-wrap--open' : ''}`}>
        <StudioSidebar onNavigate={() => setMenuOpen(false)} />
      </div>
      <div className="app-main">
        <StudioTopbar onOpenMenu={() => setMenuOpen(true)} />
        <div className="studio-mobile-nav">
          {studioNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `studio-mobile-nav__item ${isActive ? 'studio-mobile-nav__item--active' : ''}`}
            >
              {item.icon(false)}
              <span>{t(item.labelKey)}</span>
            </NavLink>
          ))}
        </div>
        <main className="page page--studio">
          <Outlet />
        </main>
      </div>
      {menuOpen ? (
        <button
          type="button"
          className="mobile-scrim"
          aria-label={t('nav.closeMenu')}
          onClick={() => setMenuOpen(false)}
        />
      ) : null}
    </div>
  )
}

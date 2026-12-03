import { useEffect, useState, type FormEvent } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChartLineUp,
  Compass,
  CreditCard,
  Gear,
  MagnifyingGlass,
  Moon,
  Stack,
  Sun,
  Translate,
  Users,
  Wallet,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Avatar, Badge, IconButton } from './ui'

function Logo({ studio = false }: { studio?: boolean }) {
  const { t } = useI18n()
  return (
    <Link to={studio ? '/studio' : '/'} className="logo" aria-label={`${t('app.name')} — ${t('app.tagline')}`} title={`${t('app.name')} — ${t('app.tagline')}`}>
      <span className="logo__mark">{t('app.name')}</span>
      <span className="logo__dot">.</span>
      {studio ? <span className="logo__suffix">studio</span> : null}
    </Link>
  )
}

function UtilityActions({ notifications = false }: { notifications?: boolean }) {
  const { db, currentUser, setLocale, setTheme } = useAppStore()
  const { t, locale } = useI18n()
  const unreadCount = db.notifications.filter((notification) => notification.userId === currentUser.id && !notification.read).length
  const dark = db.preferences.theme === 'dark' ||
    (db.preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <div className="header-actions">
      <IconButton label={t('settings.language')} onClick={() => setLocale(locale === 'en' ? 'zh' : 'en')} className="header-icon">
        <Translate size={17} />
      </IconButton>
      <IconButton label={t('settings.theme')} onClick={() => setTheme(dark ? 'light' : 'dark')} className="header-icon">
        {dark ? <Sun size={17} /> : <Moon size={17} />}
      </IconButton>
      {notifications ? (
        <Link to="/notifications" className="header-icon header-bell" aria-label={t('nav.notifications')} title={t('nav.notifications')}>
          <Bell size={18} />
          {unreadCount > 0 ? <span className="header-bell__dot">{unreadCount > 9 ? '9+' : unreadCount}</span> : null}
        </Link>
      ) : null}
      <Link to="/settings" className="header-avatar" aria-label={t('nav.settings')} title={currentUser.name}>
        <Avatar src={currentUser.avatar} name={currentUser.name} size="xs" />
      </Link>
    </div>
  )
}

const readerNav = [
  { to: '/', labelKey: 'nav.discover', end: true },
  { to: '/following', labelKey: 'nav.following' },
  { to: '/search', labelKey: 'nav.search' },
  { to: '/subscriptions', labelKey: 'nav.subscriptions' },
]

function HeaderSearch() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (location.pathname === '/search') {
      setValue(new URLSearchParams(location.search).get('q') ?? '')
    }
  }, [location.pathname, location.search])
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const query = value.trim()
    navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search')
    setOpen(false)
  }
  if (!open) {
    return (
      <button type="button" className="header-search-trigger" onClick={() => setOpen(true)} aria-label={t('nav.search')} title={t('nav.search')}>
        <MagnifyingGlass size={15} />
        <span>{t('nav.search')}</span>
        <kbd>/</kbd>
      </button>
    )
  }
  return (
    <form className="header-search" onSubmit={submit} role="search">
      <MagnifyingGlass size={15} />
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={t('discover.searchPlaceholder')}
        aria-label={t('discover.searchLabel')}
        onBlur={() => { if (!value.trim()) setOpen(false) }}
      />
      <kbd>↵</kbd>
    </form>
  )
}

export function ReaderLayout() {
  const { t } = useI18n()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])
  return (
    <div className="app-shell app-shell--reader">
      <header className="site-header">
        <div className="site-header__inner">
          <Logo />
          <nav className="site-nav" aria-label={t('nav.readerSpace')}>
            {readerNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `site-nav__link ${isActive ? 'site-nav__link--active' : ''}`}
              >
                {t(item.labelKey)}
              </NavLink>
            ))}
          </nav>
          <div className="site-header__tools">
            <HeaderSearch />
            <Link to="/studio" className="header-studio">
              {t('nav.creatorStudio')}
            </Link>
            <UtilityActions notifications />
            <button type="button" className="header-menu-button" onClick={() => setMenuOpen((open) => !open)} aria-label={t('nav.openMenu')} aria-expanded={menuOpen}>
              <span /><span /><span />
            </button>
          </div>
        </div>
        {menuOpen ? (
          <div className="header-mobile-menu">
            {readerNav.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="header-mobile-menu__link" onClick={() => setMenuOpen(false)}>
                {t(item.labelKey)}
              </NavLink>
            ))}
            <Link to="/notifications" className="header-mobile-menu__link" onClick={() => setMenuOpen(false)}>{t('nav.notifications')}</Link>
            <Link to="/studio" className="header-mobile-menu__link" onClick={() => setMenuOpen(false)}>{t('nav.creatorStudio')}</Link>
            <Link to="/settings" className="header-mobile-menu__link" onClick={() => setMenuOpen(false)}>{t('nav.settings')}</Link>
          </div>
        ) : null}
      </header>
      <main className="page page--reader">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="site-footer__inner">
          <span className="site-footer__name">{t('app.name')}</span>
          <span className="site-footer__tagline">{t('app.tagline')}</span>
          <span className="site-footer__motto">{t('app.motto')}</span>
        </div>
      </footer>
    </div>
  )
}

const studioNav = [
  { to: '/studio', labelKey: 'nav.studioOverview', icon: ChartLineUp, end: true },
  { to: '/studio/repositories', labelKey: 'nav.repositories', icon: Stack },
  { to: '/studio/subscribers', labelKey: 'nav.subscribers', icon: Users },
  { to: '/studio/earnings', labelKey: 'nav.earnings', icon: Wallet },
  { to: '/studio/payments', labelKey: 'nav.paymentSettings', icon: CreditCard },
]

export function StudioLayout() {
  const { t, locale } = useI18n()
  const { currentUser, repositoriesOwnedByCurrentUser, setLocale, setTheme, db } = useAppStore()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const dark = db.preferences.theme === 'dark' ||
    (db.preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])
  return (
    <div className="studio-shell">
      <aside className={`studio-sidebar ${menuOpen ? 'studio-sidebar--open' : ''}`}>
        <div className="studio-sidebar__top">
          <Logo studio />
          <p className="studio-sidebar__tagline">{t('app.tagline')}</p>
        </div>
        <nav className="studio-nav" aria-label={t('nav.creatorStudio')}>
          {studioNav.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `studio-nav__link ${isActive ? 'studio-nav__link--active' : ''}`}
              >
                <Icon size={16} />
                <span>{t(item.labelKey)}</span>
              </NavLink>
            )
          })}
        </nav>
        <div className="studio-sidebar__repos">
          <span className="studio-sidebar__label">{t('nav.yourRepositories')}</span>
          {repositoriesOwnedByCurrentUser.map((repository) => (
            <Link
              key={repository.id}
              to={`/studio/repositories/${repository.slug}`}
              className={`studio-repo-link ${location.pathname.startsWith(`/studio/repositories/${repository.slug}`) ? 'studio-repo-link--active' : ''}`}
            >
              <img src={repository.avatar} alt="" />
              <span>{repository.name}</span>
              <i className={`status-dot status-dot--${repository.status}`} />
            </Link>
          ))}
        </div>
        <div className="studio-sidebar__bottom">
          <Link to="/" className="studio-sidebar__back">
            <Compass size={15} />
            {t('nav.backToReader')}
          </Link>
          <Link to="/settings" className="studio-account">
            <Avatar src={currentUser.avatar} name={currentUser.name} size="xs" />
            <span>
              <strong>{currentUser.name}</strong>
              <small>@{currentUser.username}</small>
            </span>
            <Gear size={14} />
          </Link>
          <div className="studio-sidebar__utils">
            <button type="button" onClick={() => setLocale(locale === 'en' ? 'zh' : 'en')} aria-label={t('settings.language')}>
              <Translate size={15} />
            </button>
            <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={t('settings.theme')}>
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>
      </aside>
      <div className="studio-main">
        <header className="studio-topbar">
          <button type="button" className="studio-menu-button" onClick={() => setMenuOpen((open) => !open)} aria-label={t('nav.openMenu')}>
            <span /><span /><span />
          </button>
          <div className="studio-topbar__title">
            <span>{t('studio.dashboard')}</span>
            <Badge variant="demo">{t('common.developmentPreview')}</Badge>
          </div>
          <div className="studio-topbar__right">
            <Link to="/" className="studio-topbar__reader">{t('nav.backToReader')}</Link>
            <UtilityActions />
          </div>
        </header>
        <div className="studio-mobile-nav">
          {studioNav.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) => `studio-mobile-nav__item ${isActive ? 'studio-mobile-nav__item--active' : ''}`}
              >
                <Icon size={15} />
                <span>{t(item.labelKey)}</span>
              </NavLink>
            )
          })}
        </div>
        <main className="page page--studio">
          <Outlet />
        </main>
      </div>
      {menuOpen ? <button type="button" className="studio-scrim" aria-label={t('nav.closeMenu')} onClick={() => setMenuOpen(false)} /> : null}
    </div>
  )
}

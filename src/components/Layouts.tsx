import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  Books,
  ChartLineUp,
  Compass,
  CreditCard,
  DotsThree,
  Gear,
  MagnifyingGlass,
  Moon,
  PenNib,
  Plus,
  RssSimple,
  Stack,
  Sun,
  Translate,
  User,
  Users,
  Wallet,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Avatar, Badge, IconButton, useToast } from './ui'
import { ComposePostDialog } from './ComposePostDialog'

function StudioLogo() {
  const { t } = useI18n()
  return (
    <Link to="/studio" className="logo" aria-label={t('app.name')} title={`${t('app.name')} — ${t('app.tagline')}`}>
      <span className="logo__mark">{t('app.name')}</span>
      <span className="logo__dot">.</span>
      <span className="logo__suffix">studio</span>
    </Link>
  )
}

const primaryNav = [
  { to: '/', labelKey: 'nav.discover', icon: Compass, end: true },
  { to: '/following', labelKey: 'nav.following', icon: RssSimple },
  { to: '/search', labelKey: 'nav.search', icon: MagnifyingGlass },
  { to: '/subscriptions', labelKey: 'nav.subscriptions', icon: Books },
]

const secondaryNav = [
  { to: '/studio', labelKey: 'nav.creatorStudio', icon: PenNib },
  { to: '/publishers/elenachen', labelKey: 'nav.profile', icon: User },
  { to: '/settings', labelKey: 'nav.settings', icon: Gear },
]

function ReaderSidebar({ onCompose }: { onCompose: () => void }) {
  const { db, currentUser, setLocale, setTheme } = useAppStore()
  const { t, locale } = useI18n()
  const { toast } = useToast()
  const navigate = useNavigate()
  const unread = db.notifications.filter((notification) => notification.userId === currentUser.id && !notification.read).length
  const profilePath = `/publishers/${currentUser.username}`
  const dark = db.preferences.theme === 'dark' ||
    (db.preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  const startPublishing = () => {
    toast(t('sidebar.publishHint'), 'info')
    navigate('/studio/repositories')
  }

  return (
    <aside className="reader-sidebar" aria-label={t('nav.readerSpace')}>
      <div className="reader-sidebar__profile">
        <Link to={profilePath} className="reader-sidebar__avatar" title={currentUser.name} aria-label={t('nav.profile')}>
          <img src={currentUser.avatar} alt="" />
        </Link>
      </div>

      <nav className="reader-nav">
        {primaryNav.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `reader-nav__link ${isActive ? 'reader-nav__link--active' : ''}`}
              title={t(item.labelKey)}
            >
              <Icon size={18} />
              <span className="reader-nav__label">{t(item.labelKey)}</span>
            </NavLink>
          )
        })}
        <NavLink
          to="/notifications"
          className={({ isActive }) => `reader-nav__link ${isActive ? 'reader-nav__link--active' : ''}`}
          title={t('nav.notifications')}
        >
          <Bell size={18} />
          <span className="reader-nav__label">{t('nav.notifications')}</span>
          {unread > 0 ? <span className="reader-nav__badge">{unread > 9 ? '9+' : unread}</span> : null}
        </NavLink>
        <div className="reader-nav__divider" />
        {secondaryNav.map((item) => {
          const Icon = item.icon
          const to = item.to === '/publishers/elenachen' ? profilePath : item.to
          return (
            <NavLink
              key={item.to}
              to={to}
              className={({ isActive }) => `reader-nav__link ${isActive ? 'reader-nav__link--active' : ''}`}
              title={t(item.labelKey)}
            >
              <Icon size={18} />
              <span className="reader-nav__label">{t(item.labelKey)}</span>
            </NavLink>
          )
        })}
      </nav>

      <div className="reader-sidebar__create">
        <button type="button" className="reader-new reader-new--compose" onClick={onCompose} title={t('sidebar.newPost')}>
          <PenNib size={15} />
          <span className="reader-nav__label">{t('sidebar.newPost')}</span>
        </button>
        <button type="button" className="reader-new" onClick={startPublishing} title={t('sidebar.newRepository')}>
          <Plus size={15} />
          <span className="reader-nav__label">{t('sidebar.newRepository')}</span>
        </button>
      </div>

      <div className="reader-sidebar__fallback">
        <button type="button" onClick={() => setLocale(locale === 'en' ? 'zh' : 'en')} title={t('settings.language')} aria-label={t('settings.language')}>
          <Translate size={16} />
        </button>
        <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} title={t('settings.theme')} aria-label={t('settings.theme')}>
          {dark ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>
    </aside>
  )
}

function ReaderBottomNav({ onMore, onCompose }: { onMore: () => void; onCompose: () => void }) {
  const { t } = useI18n()
  return (
    <nav className="reader-bottom-nav" aria-label={t('nav.readerSpace')}>
      {primaryNav.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `reader-bottom-nav__item ${isActive ? 'reader-bottom-nav__item--active' : ''}`}
          >
            <Icon size={20} />
            <span>{t(item.labelKey)}</span>
          </NavLink>
        )
      })}
      <button type="button" className="reader-bottom-nav__item reader-bottom-nav__compose" onClick={onCompose} aria-label={t('nav.post')}>
        <PenNib size={20} />
        <span>{t('nav.post')}</span>
      </button>
      <button type="button" className="reader-bottom-nav__item" onClick={onMore} aria-label={t('nav.more')}>
        <DotsThree size={22} weight="bold" />
        <span>{t('nav.more')}</span>
      </button>
    </nav>
  )
}

function ReaderMoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { db, currentUser, setLocale, setTheme } = useAppStore()
  const { t, locale } = useI18n()
  const { toast } = useToast()
  const navigate = useNavigate()
  const dark = db.preferences.theme === 'dark' ||
    (db.preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)
  if (!open) return null
  const startPublishing = () => {
    onClose()
    toast(t('sidebar.publishHint'), 'info')
    navigate('/studio/repositories')
  }
  return (
    <div className="reader-more" role="dialog" aria-label={t('nav.more')}>
      <button type="button" className="reader-more__scrim" aria-label={t('common.close')} onClick={onClose} />
      <div className="reader-more__sheet">
        <div className="reader-more__head">
          <strong>{t('nav.more')}</strong>
          <button type="button" onClick={onClose} aria-label={t('common.close')}><X size={18} /></button>
        </div>
        <button type="button" className="reader-more__link" onClick={startPublishing}><Plus size={17} />{t('sidebar.newRepository')}</button>
        <Link to="/studio" className="reader-more__link" onClick={onClose}><PenNib size={17} />{t('nav.creatorStudio')}</Link>
        <Link to={`/publishers/${currentUser.username}`} className="reader-more__link" onClick={onClose}><User size={17} />{t('nav.profile')}</Link>
        <Link to="/notifications" className="reader-more__link" onClick={onClose}><Bell size={17} />{t('nav.notifications')}</Link>
        <Link to="/settings" className="reader-more__link" onClick={onClose}><Gear size={17} />{t('nav.settings')}</Link>
        <div className="reader-more__utils">
          <button type="button" onClick={() => setLocale(locale === 'en' ? 'zh' : 'en')}>
            <Translate size={16} />{locale === 'en' ? t('settings.chinese') : t('settings.english')}
          </button>
          <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')}>
            {dark ? <Sun size={16} /> : <Moon size={16} />}
            {dark ? t('settings.light') : t('settings.dark')}
          </button>
        </div>
      </div>
    </div>
  )
}

export function ReaderLayout() {
  const location = useLocation()
  const isPublicPage = /^\/(r|publishers)\//.test(location.pathname)
  const isRepositoryPage = /^\/r\//.test(location.pathname)
  const [moreOpen, setMoreOpen] = useState(false)
  const [composeOpen, setComposeOpen] = useState(false)
  useEffect(() => {
    setMoreOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])
  useEffect(() => {
    document.body.style.overflow = moreOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [moreOpen])

  return (
    <div className={`reader-shell ${isPublicPage ? 'reader-shell--public' : ''}`}>
      {isPublicPage ? null : <ReaderSidebar onCompose={() => setComposeOpen(true)} />}
      <div className="reader-main">
        <main className={`page page--reader ${isRepositoryPage ? 'page--repo' : ''}`}>
          <Outlet />
        </main>
      </div>
      <ReaderBottomNav onMore={() => setMoreOpen(true)} onCompose={() => setComposeOpen(true)} />
      <ComposePostDialog open={composeOpen} onClose={() => setComposeOpen(false)} />
      <ReaderMoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </div>
  )
}

/* ---------------- Creator Studio ---------------- */

const studioNav = [
  { to: '/studio', labelKey: 'nav.studioOverview', icon: ChartLineUp, end: true },
  { to: '/studio/repositories', labelKey: 'nav.repositories', icon: Stack },
  { to: '/studio/subscribers', labelKey: 'nav.subscribers', icon: Users },
  { to: '/studio/earnings', labelKey: 'nav.earnings', icon: Wallet },
  { to: '/studio/payments', labelKey: 'nav.paymentSettings', icon: CreditCard },
]

function StudioUtilityActions() {
  const { db, currentUser, setLocale, setTheme } = useAppStore()
  const { t, locale } = useI18n()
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
      <Link to="/settings" className="header-avatar" aria-label={t('nav.settings')} title={currentUser.name}>
        <Avatar src={currentUser.avatar} name={currentUser.name} size="xs" />
      </Link>
    </div>
  )
}

export function StudioLayout() {
  const { t } = useI18n()
  const { currentUser, repositoriesOwnedByCurrentUser } = useAppStore()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  useEffect(() => {
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [location.pathname])
  return (
    <div className="studio-shell">
      <aside className={`studio-sidebar ${menuOpen ? 'studio-sidebar--open' : ''}`}>
        <div className="studio-sidebar__top">
          <StudioLogo />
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
            <StudioUtilityActions />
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

import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  Check,
  Desktop,
  Gear,
  Info,
  Moon,
  Sun,
  Translate,
  Warning,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useToast, Badge, Button, Modal, PageHeader } from '../components/ui'
import type { Theme } from '../mock/types'
import { subscriptionGrantsAccess } from '../lib/access'

export function SettingsPage() {
  const {
    db,
    currentUser,
    switchCurrentUser,
    setTheme,
    setLocale,
    resetDemoData,
    subscriptionsForCurrentUser,
  } = useAppStore()
  const { t, formatDate } = useI18n()
  const { toast } = useToast()
  const [resetOpen, setResetOpen] = useState(false)
  const currentSubscriptions = subscriptionsForCurrentUser().filter((subscription) => subscriptionGrantsAccess(subscription))
  const readingListCount = db.readingList.filter((item) => item.userId === currentUser.id).length
  const themes: Array<{ value: Theme; label: string; hint: string; icon: React.ReactNode }> = [
    { value: 'light', label: t('settings.light'), hint: t('settings.lightHint'), icon: <Sun size={22} /> },
    { value: 'dark', label: t('settings.dark'), hint: t('settings.darkHint'), icon: <Moon size={22} /> },
    { value: 'system', label: t('settings.system'), hint: t('settings.systemHint'), icon: <Desktop size={22} /> },
  ]
  const localeLabel = t(`locale.${db.preferences.locale}`)
  const themeLabel = t(`theme.${db.preferences.theme}`)

  const confirmReset = () => {
    resetDemoData()
    setResetOpen(false)
    toast(t('settings.resetSuccess'), 'success')
  }

  return (
    <div className="page-stack settings-page">
      <PageHeader
        eyebrow={t('common.preferences')}
        title={t('settings.title')}
        subtitle={t('settings.subtitle')}
      />

      <div className="settings-layout">
        <section className="settings-main">
          <div className="panel settings-panel">
            <div className="settings-panel__heading">
              <div className="settings-panel__icon"><Sun size={20} /></div>
              <div>
                <h2>{t('settings.appearance')}</h2>
                <p>{t('settings.appearanceHint')}</p>
              </div>
            </div>
            <div className="theme-options">
              {themes.map((theme) => (
                <button
                  key={theme.value}
                  type="button"
                  className={`theme-option ${db.preferences.theme === theme.value ? 'theme-option--active' : ''}`}
                  onClick={() => setTheme(theme.value)}
                  aria-pressed={db.preferences.theme === theme.value}
                >
                  <span className={`theme-option__preview theme-option__preview--${theme.value}`}>
                    <span className="theme-option__preview-sidebar" />
                    <span className="theme-option__preview-body">
                      <i /><i /><i />
                    </span>
                  </span>
                  <span className="theme-option__label">
                    {theme.icon}
                    <span>
                      <strong>{theme.label}</strong>
                      <small>{theme.hint}</small>
                    </span>
                    {db.preferences.theme === theme.value ? <Check size={15} className="theme-option__check" /> : null}
                  </span>
                </button>
              ))}
            </div>
            <div className="settings-summary">{t('settings.currentTheme', { theme: themeLabel })}</div>
          </div>

          <div className="panel settings-panel">
            <div className="settings-panel__heading">
              <div className="settings-panel__icon"><Translate size={20} /></div>
              <div>
                <h2>{t('settings.language')}</h2>
                <p>{t('settings.languageHint')}</p>
              </div>
            </div>
            <div className="language-options">
              {(['en', 'zh'] as const).map((locale) => (
                <button
                  key={locale}
                  type="button"
                  className={`language-option ${db.preferences.locale === locale ? 'language-option--active' : ''}`}
                  onClick={() => setLocale(locale)}
                  aria-pressed={db.preferences.locale === locale}
                >
                  <span className="language-option__glyph">{locale === 'en' ? 'En' : '中'}</span>
                  <span>
                    <strong>{t(`locale.${locale}`)}</strong>
                    <small>{locale === 'en' ? `${t('locale.en')} · ${t('common.default')}` : t('locale.zh')}</small>
                  </span>
                  {db.preferences.locale === locale ? <span className="language-option__check"><Check size={13} weight="bold" /></span> : null}
                </button>
              ))}
            </div>
            <div className="settings-summary">{t('settings.currentLanguage', { language: localeLabel })}</div>
            <p className="settings-smallprint">{t('settings.languageHelp')}</p>
          </div>

          <div className="panel settings-panel">
            <div className="settings-panel__heading">
              <div className="settings-panel__icon"><Info size={20} /></div>
              <div>
                <h2>{t('settings.demoData')}</h2>
                <p>{t('settings.demoDataHint')}</p>
              </div>
            </div>
            <div className="settings-data-grid">
              <div>
                <span>{t('settings.localStorage')}</span>
                <p>{t('settings.localStorageBody')}</p>
              </div>
              <div>
                <span>{t('settings.dataNote')}</span>
                <p>{t('settings.demoWarning')}</p>
              </div>
            </div>
            <div className="settings-data-footer">
              <span className="demo-caption"><Warning size={15} />{t('settings.demoWarning')}</span>
              <Button variant="danger" size="sm" onClick={() => setResetOpen(true)}>
                {t('settings.resetData')}
              </Button>
            </div>
          </div>
        </section>

        <aside className="settings-aside">
          <div className="panel profile-summary-card">
            <div className="profile-summary-card__top">
              <img src={currentUser.avatar} alt="" className="profile-summary-card__avatar" />
              <Badge variant="accent">{t('common.developmentPreview')}</Badge>
            </div>
            <h2>{currentUser.name}</h2>
            <span className="profile-summary-card__handle">@{currentUser.username}</span>
            <p>{currentUser.bio}</p>
            <dl className="mini-dl">
              <div><dt>{t('settings.accountJoined')}</dt><dd>{formatDate(currentUser.joinedAt)}</dd></div>
              <div><dt>{t('nav.subscriptions')}</dt><dd>{currentSubscriptions.length}</dd></div>
              <div><dt>{t('common.readingList')}</dt><dd>{readingListCount}</dd></div>
            </dl>
            <label className="demo-account-field">
              <span><Badge variant="demo">{t('demo.account')}</Badge>{t('demo.prototypeOnly')}</span>
              <select value={currentUser.id} onChange={(event) => switchCurrentUser(event.target.value)} aria-label={t('demo.switchAccount')}>
                {db.users.filter((user) => user.role === 'creator' || user.role === 'publisher').map((user) => (
                  <option key={user.id} value={user.id}>{user.name}</option>
                ))}
              </select>
              <small>{t('demo.switchHint')}</small>
            </label>
            <div className="profile-summary-card__actions">
              <Link to={`/publishers/${currentUser.username}`} className="button button--secondary button--sm button--full">
                {t('common.viewPublisher')}
              </Link>
              <Link to="/studio" className="button button--primary button--sm button--full">
                {t('settings.openCreatorStudio')}
              </Link>
            </div>
          </div>

          <div className="panel settings-links-card">
            <div className="settings-links-card__heading">
              <Gear size={18} />
              <span>{t('settings.readingPreferences')}</span>
            </div>
            <Link to="/notifications" className="settings-link-row">
              <span>{t('settings.notificationsSettings')}</span>
              <ArrowUpRight size={15} />
            </Link>
            <Link to="/studio/payments" className="settings-link-row">
              <span>{t('settings.creatorPayment')}</span>
              <ArrowUpRight size={15} />
            </Link>
            <Link to="/studio" className="settings-link-row">
              <span>{t('nav.creatorStudio')}</span>
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <div className="panel settings-note-card">
            <span className="badge badge--demo">{t('settings.demoBadge')}</span>
            <div className="settings-brand">
              <strong>{t('app.name')}</strong>
              <span>{t('app.tagline')}</span>
              <small>{t('app.motto')}</small>
            </div>
            <h3>{t('settings.about')}</h3>
            <p>{t('settings.aboutBody')}</p>
            <small>{t('settings.version')}</small>
          </div>
        </aside>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title={t('settings.resetTitle')}
        subtitle={t('settings.resetDemoNotice')}
        footer={
          <div className="modal-footer-grid">
            <Button variant="ghost" onClick={() => setResetOpen(false)}>{t('common.cancel')}</Button>
            <Button variant="danger" onClick={confirmReset}>{t('settings.resetConfirm')}</Button>
          </div>
        }
      >
        <p className="modal-copy">{t('settings.resetBody')}</p>
        <div className="inline-notice inline-notice--warning">
          <Warning size={18} />
          <span>{t('settings.demoWarning')}</span>
        </div>
      </Modal>
    </div>
  )
}

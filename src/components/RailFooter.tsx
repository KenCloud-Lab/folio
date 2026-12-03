import { Moon, Sun, Translate } from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'

export function RailFooter() {
  const { db, setLocale, setTheme } = useAppStore()
  const { t, locale } = useI18n()
  const dark = db.preferences.theme === 'dark' ||
    (db.preferences.theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches)

  return (
    <div className="bfeed-rail__footer">
      <div className="bfeed-rail__utils">
        <button type="button" onClick={() => setLocale(locale === 'en' ? 'zh' : 'en')} title={t('settings.language')}>
          <Translate size={14} />
          <span>{locale === 'en' ? 'EN' : '中文'}</span>
        </button>
        <button type="button" onClick={() => setTheme(dark ? 'light' : 'dark')} title={t('settings.theme')}>
          {dark ? <Sun size={14} /> : <Moon size={14} />}
          <span>{dark ? t('settings.light') : t('settings.dark')}</span>
        </button>
      </div>
      <div className="bfeed-rail__rule" />
      <div className="bfeed-rail__brand">
        <strong>{t('app.name')}</strong>
        <p>{t('app.tagline')}</p>
      </div>
    </div>
  )
}

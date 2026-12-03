import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useI18n } from '../i18n'

export function FeedTabs({ right }: { right?: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="bfeed-head">
      <div className="bfeed-tabs" role="tablist" aria-label={t('nav.readerSpace')}>
        <NavLink to="/" end className={({ isActive }) => `bfeed-tabs__item ${isActive ? 'bfeed-tabs__item--active' : ''}`}>
          {t('nav.discover')}
        </NavLink>
        <NavLink to="/following" className={({ isActive }) => `bfeed-tabs__item ${isActive ? 'bfeed-tabs__item--active' : ''}`}>
          {t('nav.following')}
        </NavLink>
      </div>
      {right ? <div className="bfeed-head__right">{right}</div> : null}
    </div>
  )
}

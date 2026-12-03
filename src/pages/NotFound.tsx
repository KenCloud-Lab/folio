import { Link, useLocation } from 'react-router-dom'
import { ArrowLeft, Compass, LockKey } from '@phosphor-icons/react'
import { useI18n } from '../i18n'

export function NotFoundPage() {
  const { t } = useI18n()
  const location = useLocation()
  const isStudio = location.pathname.startsWith('/studio')
  return (
    <div className="not-found-page">
      <div className="not-found-page__brand">
        <span className="brand__mark">f</span>
        <span>{t('app.name')}</span>
      </div>
      <div className="not-found-card">
        <div className="not-found-card__icon"><Compass size={28} /></div>
        <span className="kicker">{isStudio ? t('nav.studio') : t('nav.reader')}</span>
        <h1>{t('error.notFound')}</h1>
        <p>{t('error.notFoundBody')}</p>
        <div className="not-found-card__actions">
          <Link to={isStudio ? '/studio' : '/'} className="button button--primary button--md">
            <ArrowLeft size={16} />
            {isStudio ? t('error.goStudio') : t('error.goHome')}
          </Link>
        </div>
      </div>
    </div>
  )
}

export function AccessDeniedPage({ studio = false }: { studio?: boolean }) {
  const { t } = useI18n()
  return (
    <div className="not-found-page">
      <div className="not-found-page__brand">
        <span className="brand__mark">f</span>
        <span>{t('app.name')}</span>
      </div>
      <div className="not-found-card">
        <div className="not-found-card__icon"><LockKey size={27} /></div>
        <span className="kicker">{t('error.accessDenied')}</span>
        <h1>{t('error.accessDenied')}</h1>
        <p>{t('error.accessDeniedBody')}</p>
        <div className="not-found-card__actions">
          <Link to={studio ? '/studio' : '/'} className="button button--primary button--md">
            <ArrowLeft size={16} />
            {studio ? t('error.goStudio') : t('error.goHome')}
          </Link>
        </div>
      </div>
    </div>
  )
}

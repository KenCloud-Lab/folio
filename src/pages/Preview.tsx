import { Link, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  Eye,
  Info,
  ShieldCheck,
  User,
  UsersThree,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { RepositoryReaderView } from './Reader'
import { Avatar, Badge, EmptyState } from '../components/ui'

export function PreviewPage() {
  const { slug = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { repositoryBySlug, currentUser } = useAppStore()
  const { t } = useI18n()
  const repository = repositoryBySlug(slug)
  const identity = searchParams.get('identity') === 'subscriber' ? 'subscriber' : 'visitor'

  if (!repository) {
    return (
      <div className="not-found-page">
        <EmptyState
          icon={<Eye size={26} />}
          title={t('error.previewUnavailable')}
          body={t('error.previewUnavailableBody')}
          action={<Link to="/studio" className="button button--secondary">{t('error.goStudio')}</Link>}
        />
      </div>
    )
  }
  if (repository.publisherId !== currentUser.id) {
    return (
      <div className="not-found-page">
        <EmptyState
          icon={<ShieldCheck size={26} />}
          title={t('error.accessDenied')}
          body={t('error.accessDeniedBody')}
          action={<Link to="/" className="button button--secondary">{t('error.goHome')}</Link>}
        />
      </div>
    )
  }

  const setIdentity = (next: 'visitor' | 'subscriber') => {
    const params = new URLSearchParams(searchParams)
    params.set('identity', next)
    setSearchParams(params, { replace: true })
  }

  return (
    <div className="preview-shell">
      <div className="preview-banner">
        <div className="preview-banner__brand">
          <span className="brand__mark">f</span>
          <span>{t('app.name')}</span>
          <span className="preview-banner__divider" />
          <Badge variant="demo">{t('preview.modeBadge')}</Badge>
        </div>
        <div className="preview-banner__center">
          <img src={repository.avatar} alt="" />
          <div>
            <strong>{repository.name}</strong>
            <span>{t('preview.description')}</span>
          </div>
        </div>
        <div className="preview-banner__actions">
          <div className="preview-identity-switch" role="group" aria-label={t('preview.previewAs')}>
            <button
              type="button"
              className={identity === 'visitor' ? 'is-active' : ''}
              onClick={() => setIdentity('visitor')}
              aria-pressed={identity === 'visitor'}
            >
              <User size={15} />{t('preview.visitor')}
            </button>
            <button
              type="button"
              className={identity === 'subscriber' ? 'is-active' : ''}
              onClick={() => setIdentity('subscriber')}
              aria-pressed={identity === 'subscriber'}
            >
              <UsersThree size={15} />{t('preview.subscriber')}
            </button>
          </div>
          <Link to={`/studio/repositories/${repository.slug}/access`} className="button button--secondary button--sm">
            <ArrowLeft size={15} />{t('preview.exit')}
          </Link>
          <Link to={`/r/${repository.slug}`} className="preview-banner__avatar" aria-label={t('preview.openFull')} title={t('preview.openFull')}>
            <Avatar src={currentUser.avatar} name={currentUser.name} size="xs" />
          </Link>
        </div>
      </div>
      <div className={`preview-identity-notice preview-identity-notice--${identity}`}>
        <Info size={15} />
        <span>{identity === 'visitor' ? t('preview.noticeVisitor') : t('preview.noticeSubscriber')}</span>
        <span className="preview-identity-notice__policy">{t('preview.previewNote')}</span>
      </div>
      <div className="preview-content">
        <RepositoryReaderView repository={repository} forcedAudience={identity} previewMode />
      </div>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BookmarkSimple,
  Books,
  CheckCircle,
  GitCommit,
  RssSimple,
  Users,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { EmptyState, PageHeader, Badge, buttonStyles } from '../components/ui'
import { subscriptionGrantsAccess } from '../lib/access'
import { excerptFromMarkdown } from '../lib/text'

type FollowingTab = 'all' | 'recent' | 'reading'

export function FollowingPage() {
  const { db, currentUser, userById, repositoryById, subscriptionsForCurrentUser, plansForRepository } = useAppStore()
  const { t, formatDate, formatRelative, formatNumber } = useI18n()
  const [tab, setTab] = useState<FollowingTab>('all')

  const validSubscriptions = subscriptionsForCurrentUser().filter((subscription) => subscriptionGrantsAccess(subscription))
  const subscribedRepoIds = new Set(validSubscriptions.map((subscription) => subscription.repositoryId))
  const readingListIds = new Set(
    db.readingList.filter((item) => item.userId === currentUser.id).map((item) => item.repositoryId),
  )
  const updates = useMemo(() => {
    return validSubscriptions
      .map((subscription) => ({
        subscription,
        repository: repositoryById(subscription.repositoryId),
      }))
      .filter((item) => Boolean(item.repository))
      .sort((a, b) => Date.parse(b.repository!.updatedAt) - Date.parse(a.repository!.updatedAt))
  }, [validSubscriptions, repositoryById])
  const recentThreshold = Date.now() - 14 * 86_400_000
  const readingUpdates = updates.filter((item) => readingListIds.has(item.repository!.id))
  const visible = tab === 'recent'
    ? updates.filter((item) => Date.parse(item.repository!.updatedAt) >= recentThreshold)
    : tab === 'reading'
      ? readingUpdates
      : updates
  const unreadUpdates = updates.filter((item) => Date.parse(item.repository!.updatedAt) > Date.now() - 7 * 86_400_000).length

  const tabs: Array<{ id: FollowingTab; label: string; count: number }> = [
    { id: 'all', label: t('following.all'), count: updates.length },
    { id: 'recent', label: t('following.recent'), count: updates.filter((item) => Date.parse(item.repository!.updatedAt) >= recentThreshold).length },
    { id: 'reading', label: t('following.readingList'), count: readingUpdates.length },
  ]

  return (
    <div className="page-stack following-page">
      <PageHeader
        eyebrow={<span className="eyebrow-with-icon"><RssSimple size={14} />{t('nav.following')}</span>}
        title={t('following.title')}
        subtitle={t('following.subtitle')}
        actions={
          <Link to="/subscriptions" className={buttonStyles('secondary', 'sm')}>
            {t('nav.subscriptions')}
            <ArrowRight size={15} />
          </Link>
        }
      />
      <div className="following-summary">
        <div className="following-summary__stat">
          <span>{t('library.activeSubscriptions')}</span>
          <strong>{validSubscriptions.length}</strong>
        </div>
        <div className="following-summary__stat">
          <span>{t('following.publicationCount')}</span>
          <strong>{unreadUpdates}</strong>
        </div>
        <div className="following-summary__stat">
          <span>{t('common.readingList')}</span>
          <strong>{readingUpdates.length}</strong>
        </div>
        <Link to="/discover" className="following-summary__link">
          {t('following.browse')} <ArrowRight size={15} />
        </Link>
      </div>

      <div className="content-with-rail">
        <section>
          <div className="tabs tabs--underline" role="tablist" aria-label={t('following.title')}>
            {tabs.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`tabs__item ${tab === item.id ? 'tabs__item--active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                {item.label}
                <span className="tabs__count">{item.count}</span>
              </button>
            ))}
          </div>

          {visible.length > 0 ? (
            <div className="update-list">
              {visible.map(({ subscription, repository }) => {
                if (!repository) return null
                const publisher = userById(repository.publisherId)
                const plan = db.plans.find((item) => item.id === subscription.planId)
                const saved = readingListIds.has(repository.id)
                return (
                  <article className="update-card panel" key={subscription.id}>
                    <div className="update-card__rail">
                      <span className="update-card__date">{formatDate(repository.latestCommit.committedAt, { month: 'short', day: 'numeric' })}</span>
                      <span className="update-card__line" />
                      <span className="update-card__dot" />
                    </div>
                    <div className="update-card__main">
                      <div className="update-card__top">
                        <img src={repository.avatar} alt="" className="update-card__mark" />
                        <div className="update-card__identity">
                          <Link to={`/r/${repository.slug}`} className="update-card__repo">{repository.name}</Link>
                          <span>
                            <Link to={`/publishers/${publisher?.username}`}>{publisher?.name}</Link>
                            <i>·</i>
                            {t('following.since', { date: formatDate(subscription.startedAt, { month: 'short', year: 'numeric' }) })}
                          </span>
                        </div>
                        <div className="update-card__badges">
                          {saved ? <BookmarkSimple size={16} weight="fill" className="saved-icon" /> : null}
                          <Badge variant={subscription.status === 'active' ? 'success' : 'warning'}>
                            {t(`common.${subscription.status}`)}
                          </Badge>
                          <Badge variant="outline">{plan?.billingCycle === 'yearly' ? t('common.yearly') : t('common.monthly')}</Badge>
                        </div>
                      </div>

                      <div className="commit-preview">
                        <div className="commit-preview__header">
                          <span className="commit-preview__label">
                            <GitCommit size={15} />
                            {t('following.latestCommit')}
                          </span>
                          <span className="commit-preview__date">{formatRelative(repository.latestCommit.committedAt)}</span>
                        </div>
                        <p>{repository.latestCommit.message}</p>
                        <div className="commit-preview__meta">
                          <code>{repository.latestCommit.shortHash}</code>
                          <span>{publisher?.name}</span>
                          <span>{repository.defaultBranch}</span>
                        </div>
                      </div>

                      <p className="update-card__excerpt">{excerptFromMarkdown(repository.readme, 210)}</p>
                      <div className="update-card__footer">
                        <div className="update-card__footer-meta">
                          <span><Users size={14} />{t('common.subscribers', { count: formatNumber(repository.subscriberCount) })}</span>
                          <span>{t('reader.updated', { date: formatRelative(repository.updatedAt) })}</span>
                        </div>
                        <div className="update-card__actions">
                          <Link to={`/subscriptions`} className="button button--ghost button--sm">{t('library.manage')}</Link>
                          <Link to={`/r/${repository.slug}`} className="button button--secondary button--sm">
                            {t('following.viewUpdate')} <ArrowRight size={14} />
                          </Link>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon={tab === 'reading' ? <BookmarkSimple size={26} /> : <CheckCircle size={26} />}
              title={
                tab === 'reading'
                  ? t('following.readingListEmpty')
                  : tab === 'recent'
                    ? t('following.noRecent')
                    : t('following.empty')
              }
              body={
                tab === 'reading'
                  ? t('following.readingListEmptyBody')
                  : tab === 'recent'
                    ? t('following.noRecentBody')
                    : t('following.emptyBody')
              }
              action={
                tab === 'reading'
                  ? <Link to="/subscriptions" className={buttonStyles('secondary', 'sm')}>{t('following.openLibrary')}</Link>
                  : <Link to="/discover" className={buttonStyles('secondary', 'sm')}>{t('following.explore')}</Link>
              }
            />
          )}
        </section>

        <aside className="following-rail">
          <div className="panel rail-card">
            <div className="rail-card__heading">
              <RssSimple size={18} />
              <h3>{t('following.readingList')}</h3>
            </div>
            <p>{t('following.readingListHint')}</p>
            {readingUpdates.length > 0 ? (
              <div className="rail-list">
                {readingUpdates.slice(0, 4).map(({ repository }) => (
                  repository ? (
                    <Link key={repository.id} className="rail-repo" to={`/r/${repository.slug}`}>
                      <img src={repository.avatar} alt="" />
                      <span>
                        <strong>{repository.name}</strong>
                        <small>{formatRelative(repository.updatedAt)}</small>
                      </span>
                    </Link>
                  ) : null
                ))}
              </div>
            ) : (
              <p className="rail-empty">{t('following.readingListEmptyBody')}</p>
            )}
            <Link to="/subscriptions" className="rail-footer-link">
              {t('following.openLibrary')} <ArrowRight size={14} />
            </Link>
          </div>
          <div className="panel rail-card rail-card--muted">
            <div className="rail-card__heading">
              <Books size={18} />
              <h3>{t('library.title')}</h3>
            </div>
            <div className="rail-stat-row"><span>{t('library.activeSubscriptions')}</span><strong>{validSubscriptions.length}</strong></div>
            <div className="rail-stat-row"><span>{t('common.readingList')}</span><strong>{readingUpdates.length}</strong></div>
            <div className="rail-stat-row"><span>{t('common.repositories')}</span><strong>{subscribedRepoIds.size}</strong></div>
            <p className="rail-smallprint">{t('library.demoNote')}</p>
          </div>
        </aside>
      </div>
    </div>
  )
}

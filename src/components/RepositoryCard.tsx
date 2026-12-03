import { Link } from 'react-router-dom'
import { ArrowUpRight, BookmarkSimple, Check, GitCommit, Lock, LockOpen, Users } from '@phosphor-icons/react'
import type { Repository } from '../mock/types'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useSubscribeModal } from './SubscribeDialog'
import { Badge } from './ui'
import { Sparkline } from './Charts'
import { getEntitledSubscription, resolveAccessBoundary } from '../lib/access'
import { excerptFromMarkdown } from '../lib/text'

export function RepositoryCard({
  repository,
  variant,
  compact = false,
  hideOverlay = false,
}: {
  repository: Repository
  variant?: 'default' | 'featured' | 'compact'
  compact?: boolean
  hideOverlay?: boolean
}) {
  const { db, currentUser, userById, subscriptionsForCurrentUser, toggleReadingList, policyForRepository, commitsForRepository } = useAppStore()
  const { t, formatRelative, formatNumber, formatDate } = useI18n()
  const { openSubscribe } = useSubscribeModal()
  const publisher = userById(repository.publisherId)
  const isOwner = repository.publisherId === currentUser.id
  const entitledSubscription = getEntitledSubscription(subscriptionsForCurrentUser(), currentUser.id, repository.id)
  const canRead = isOwner || repository.accessModel === 'free' || Boolean(entitledSubscription)
  const inReadingList = db.readingList.some(
    (item) => item.userId === currentUser.id && item.repositoryId === repository.id,
  )
  const excerpt = excerptFromMarkdown(repository.readme, compact ? 112 : 164)
  const boundary = resolveAccessBoundary(repository, policyForRepository(repository.id), commitsForRepository(repository.id))
  const primaryTopic = repository.topics[0]
  const cardClass = `repo-card repo-card--${variant ?? 'default'} repo-card--${repository.cardStyle}`

  const onSubscribe = () => {
    if (!canRead) openSubscribe(repository.id)
  }

  return (
    <article className={cardClass}>
      {!hideOverlay ? (
        <Link
          to={`/r/${repository.slug}`}
          className="repo-card__overlay"
          aria-label={repository.name}
        />
      ) : null}

      <div className="repo-card__media">
        <img src={repository.coverImage} alt="" />
        <div className="repo-card__media-badges">
          <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
            {repository.accessModel === 'paid' ? t('badge.paid') : t('badge.free')}
          </Badge>
          {repository.featured ? <Badge variant="outline">{t('discover.featuredBadge')}</Badge> : null}
        </div>
        {repository.cardStyle === 'data' ? (
          <div className="repo-card__media-data">
            <span>{t('discover.readsThisWeek')}</span>
            <strong>{formatNumber(repository.stats.weeklyReads[repository.stats.weeklyReads.length - 1])}</strong>
            <Sparkline values={repository.stats.weeklyReads} />
          </div>
        ) : null}
      </div>

      <div className="repo-card__body">
        <div className="repo-card__topline">
          <span className="repo-card__mark">
            <img src={repository.avatar} alt="" />
          </span>
          <div className="repo-card__identity">
            <span className="repo-card__category">{t(`category.${repository.category}`)}</span>
            <Link
              to={`/publishers/${publisher?.username}`}
              className="repo-card__publisher"
              onClick={(event) => event.stopPropagation()}
            >
              {publisher?.name}
            </Link>
          </div>
          <span className="repo-card__updated">{formatRelative(repository.updatedAt)}</span>
        </div>

        <div className="repo-card__headline">
          <Link to={`/r/${repository.slug}`} className="repo-card__title">{repository.name}</Link>
          <p className="repo-card__description">{repository.description}</p>
        </div>

        <div className={`repo-card__excerpt-area repo-card__excerpt-area--${repository.cardStyle}`}>
          <span className="repo-card__excerpt-label">{t('discover.readmeExcerpt')}</span>
          {repository.cardStyle === 'code' ? (
            <p className="repo-card__code-excerpt"><span>&gt;</span> {excerpt}</p>
          ) : (
            <p className="repo-card__excerpt">{excerpt}</p>
          )}
        </div>

        <div className="repo-card__topics">
          {repository.topics.slice(0, 3).map((topic) => (
            <Link
              to={`/search?q=${encodeURIComponent(topic)}`}
              className="topic-chip topic-chip--sm"
              key={topic}
              onClick={(event) => event.stopPropagation()}
            >
              {topic}
            </Link>
          ))}
          {primaryTopic && repository.topics.length > 3 ? (
            <span className="topic-chip topic-chip--sm topic-chip--muted">+{repository.topics.length - 3}</span>
          ) : null}
        </div>

        <div className="repo-card__meta">
          <span className="repo-card__meta-item">
            <Users size={15} />
            {t('common.subscribers', { count: formatNumber(repository.subscriberCount) })}
          </span>
          <span className="repo-card__meta-item">
            <GitCommit size={15} />
            {formatRelative(repository.updatedAt)}
          </span>
          {repository.accessModel === 'paid' && boundary.iso ? (
            <span className="repo-card__meta-item repo-card__meta-item--boundary">
              <LockOpen size={15} />
              {t('discover.freeThrough', { date: formatDate(boundary.iso, { month: 'short', day: 'numeric' }) })}
            </span>
          ) : null}
        </div>

        <div className="repo-card__footer">
          <div className="repo-card__latest">
            <span>{t('discover.latestUpdate')}</span>
            <p>{repository.latestCommit.message}</p>
            <small>{formatDate(repository.latestCommit.committedAt, { month: 'short', day: 'numeric' })}</small>
          </div>
          <div className="repo-card__actions">
            <button
              type="button"
              className={`bookmark-button ${inReadingList ? 'bookmark-button--active' : ''}`}
              aria-label={inReadingList ? t('reader.removeFromList') : t('reader.saveToList')}
              title={inReadingList ? t('reader.removeFromList') : t('reader.saveToList')}
              onClick={(event) => {
                event.stopPropagation()
                toggleReadingList(repository.id)
              }}
            >
              <BookmarkSimple size={16} weight={inReadingList ? 'fill' : 'regular'} />
            </button>
            {isOwner ? (
              <Badge variant="neutral">{t('common.owner')}</Badge>
            ) : canRead ? (
              <Link
                to={`/r/${repository.slug}`}
                className="button button--secondary button--sm"
                onClick={(event) => event.stopPropagation()}
              >
                {entitledSubscription ? <Check size={14} /> : null}
                {entitledSubscription ? t('common.subscribed') : t('common.read')}
              </Link>
            ) : (
              <button
                type="button"
                className="button button--primary button--sm"
                onClick={(event) => {
                  event.stopPropagation()
                  onSubscribe()
                }}
              >
                <Lock size={14} />
                {t('common.subscribe')}
              </button>
            )}
            {!hideOverlay ? (
              <Link
                to={`/r/${repository.slug}`}
                className="repo-card__arrow"
                aria-label={t('discover.viewPublication')}
                onClick={(event) => event.stopPropagation()}
              >
                <ArrowUpRight size={16} />
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  )
}

export function CompactRepositoryRow({ repository }: { repository: Repository }) {
  const { currentUser, userById, subscriptionsForCurrentUser } = useAppStore()
  const { t, formatRelative, formatNumber } = useI18n()
  const { openSubscribe } = useSubscribeModal()
  const publisher = userById(repository.publisherId)
  const isOwner = repository.publisherId === currentUser.id
  const entitled = getEntitledSubscription(subscriptionsForCurrentUser(), currentUser.id, repository.id)
  return (
    <div className="compact-repo">
      <img src={repository.avatar} alt="" className="compact-repo__mark" />
      <div className="compact-repo__copy">
        <Link to={`/r/${repository.slug}`}>{repository.name}</Link>
        <span>{publisher?.name} · {formatRelative(repository.updatedAt)}</span>
      </div>
      <span className="compact-repo__subs">
        <Users size={14} />
        {formatNumber(repository.subscriberCount)}
      </span>
      {isOwner ? (
        <Badge variant="neutral">{t('common.owner')}</Badge>
      ) : entitled || repository.accessModel === 'free' ? (
        <Link to={`/r/${repository.slug}`} className="button button--ghost button--sm">
          {t('common.read')}
        </Link>
      ) : (
        <button type="button" className="button button--soft button--sm" onClick={() => openSubscribe(repository.id)}>
          {t('common.subscribe')}
        </button>
      )}
    </div>
  )
}

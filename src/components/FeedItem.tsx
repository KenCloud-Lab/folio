import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  Bookmark,
  Copy,
  Ellipsis,
  ExternalLink,
  Flag,
  GitCommit,
  Heart,
  Lock,
  MessageCircle,
  Repeat2,
  Share,
  User,
  EyeOff,
  VolumeX,
} from 'lucide-react'
import type { Repository, User as Publisher } from '../mock/types'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useSubscribeModal } from './SubscribeDialog'
import { useToast } from './ui'
import { getEntitledSubscription } from '../lib/access'
import { extractMeaningfulImage, extractReadmePreview, formatCompactCount } from '../lib/text'
import { getRepositoryActivity, type RepositoryActivity as Activity } from '../lib/activity'

function PostAvatar({ publisher }: { publisher?: Publisher }) {
  return (
    <Link to={`/publishers/${publisher?.username}`} className="bfeed-post__avatar" aria-label={publisher?.name}>
      <img src={publisher?.avatar} alt="" />
    </Link>
  )
}

function AuthorMeta({
  publisher,
  sameIdentity,
  time,
  fullTime,
}: {
  publisher?: Publisher
  sameIdentity: boolean
  time: string
  fullTime: string
}) {
  return (
    <div className="bfeed-post__author">
      <Link to={`/publishers/${publisher?.username}`} className="bfeed-post__name">{publisher?.name}</Link>
      {sameIdentity ? null : <span className="bfeed-post__handle">@{publisher?.username}</span>}
      {time ? (
        <>
          <span className="bfeed-post__dot">·</span>
          <span className="bfeed-post__time" title={fullTime}>{time}</span>
        </>
      ) : null}
    </div>
  )
}

/**
 * A differentiated, theme-aware fallback cover. It is only rendered when no
 * usable repository image exists or every image candidate fails to load.
 */
function GeneratedCover({ title, topics }: { title: string; topics: string[] }) {
  const { t } = useI18n()
  const seed = Array.from(title).reduce((total, character) => (total * 31 + character.charCodeAt(0)) >>> 0, 7)
  const angle = 120 + (seed % 80)
  const x = 20 + (seed % 60)
  const y = 25 + ((seed >>> 3) % 50)
  const monogram = title
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join('')
    .toUpperCase() || '#'

  return (
    <div
      className="bfeed-generated-cover"
      style={{ '--cover-angle': `${angle}deg`, '--cover-x': `${x}%`, '--cover-y': `${y}%` } as CSSProperties}
      role="img"
      aria-label={title}
    >
      <span className="bfeed-generated-cover__eyebrow">{t('feed.repositoryLabel')}</span>
      <span className="bfeed-generated-cover__monogram">{monogram}</span>
      <span className="bfeed-generated-cover__title">{title}</span>
      {topics.length ? <span className="bfeed-generated-cover__topics">{topics.slice(0, 2).map((topic) => `#${topic}`).join('  ')}</span> : null}
    </div>
  )
}

function RepositoryPreviewCard({
  repository,
  title,
  description,
  coverSrc,
  onCoverError,
}: {
  repository: Repository
  title: string
  description: string
  coverSrc: string | null
  onCoverError: () => void
}) {
  const { t } = useI18n()
  return (
    <Link
      to={`/r/${repository.slug}`}
      className="bfeed-repo-card"
      aria-label={t('feed.openRepositoryNamed', { name: title })}
    >
      <div className="bfeed-repo-card__cover">
        {coverSrc ? (
          <img
            src={coverSrc}
            alt=""
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={onCoverError}
          />
        ) : (
          <GeneratedCover title={title} topics={repository.topics} />
        )}
      </div>
      <div className="bfeed-repo-card__body">
        <div className="bfeed-repo-card__title-row">
          <span className="bfeed-repo-card__title">{title}</span>
          <ExternalLink size={13} />
        </div>
        {description ? <p className="bfeed-repo-card__description">{description}</p> : null}
        <span className="bfeed-repo-card__source">github.com / {repository.fullName}</span>
      </div>
    </Link>
  )
}

function RepositoryActivity({ activity, href }: { activity: Activity; href: string }) {
  const { t } = useI18n()
  const hasScale = activity.kind || activity.filesChanged > 0 || activity.additions > 0 || activity.deletions > 0
  if (!activity.message && !hasScale) return null

  return (
    <section className="bfeed-post__activity" aria-label={t('feed.activity.title')}>
      {activity.message ? (
        <Link to={href} className="bfeed-post__commit" title={activity.message}>
          <GitCommit size={14} />
          <span>{activity.message}</span>
        </Link>
      ) : null}
      {hasScale ? (
        <div className="bfeed-post__activity-meta">
          {activity.kind ? <span>{t(`feed.activity.${activity.kind}`)}</span> : null}
          {activity.filesChanged > 0 ? (
            <span>
              {activity.filesChanged === 1
                ? t('feed.activity.fileChanged', { count: activity.filesChanged })
                : t('feed.activity.filesChanged', { count: activity.filesChanged })}
            </span>
          ) : null}
          {activity.additions > 0 || activity.deletions > 0 ? <span>+{activity.additions} / -{activity.deletions}</span> : null}
        </div>
      ) : null}
    </section>
  )
}

function PostActions({
  discussionCount,
  discussionHref,
  reposted,
  repostCount,
  liked,
  likeCount,
  saved,
  onRepost,
  onLike,
  onSave,
  onShare,
  more,
}: {
  discussionCount: number
  discussionHref: string
  reposted: boolean
  repostCount: number
  liked: boolean
  likeCount: number
  saved: boolean
  onRepost: () => void
  onLike: () => void
  onSave: () => void
  onShare: () => void
  more: ReactNode
}) {
  const { t, formatNumber } = useI18n()
  const withCount = (label: string, count: number) => count > 0 ? `${label} · ${formatNumber(count)}` : label

  return (
    <div className="bfeed-post__actions">
      <Link
        to={discussionHref}
        className="bfeed-post__action"
        aria-label={withCount(t('feed.discuss'), discussionCount)}
        title={withCount(t('feed.discuss'), discussionCount)}
        data-tooltip={withCount(t('feed.discuss'), discussionCount)}
      >
        <MessageCircle size={20} strokeWidth={1.8} />
        {discussionCount > 0 ? <span>{formatCompactCount(discussionCount)}</span> : null}
      </Link>

      <button
        type="button"
        className={`bfeed-post__action ${reposted ? 'bfeed-post__action--reposted' : ''}`}
        onClick={onRepost}
        aria-label={withCount(t('feed.repost'), repostCount)}
        title={withCount(t('feed.repost'), repostCount)}
        data-tooltip={withCount(t('feed.repost'), repostCount)}
        aria-pressed={reposted}
      >
        <Repeat2 size={20} strokeWidth={1.8} />
        {repostCount > 0 ? <span>{formatCompactCount(repostCount)}</span> : null}
      </button>

      <button
        type="button"
        className={`bfeed-post__action ${liked ? 'bfeed-post__action--liked' : ''}`}
        onClick={onLike}
        aria-label={withCount(t('feed.like'), likeCount)}
        title={withCount(t('feed.like'), likeCount)}
        data-tooltip={withCount(t('feed.like'), likeCount)}
        aria-pressed={liked}
      >
        <Heart size={20} strokeWidth={1.8} fill={liked ? 'currentColor' : 'none'} />
        {likeCount > 0 ? <span>{formatCompactCount(likeCount)}</span> : null}
      </button>

      <button
        type="button"
        className={`bfeed-post__action ${saved ? 'bfeed-post__action--saved' : ''}`}
        onClick={onSave}
        aria-label={saved ? t('reader.removeFromList') : t('reader.saveToList')}
        title={t('common.save')}
        data-tooltip={t('common.save')}
        aria-pressed={saved}
      >
        <Bookmark size={20} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} />
      </button>

      <button
        type="button"
        className="bfeed-post__action"
        onClick={onShare}
        aria-label={t('common.share')}
        title={t('common.share')}
        data-tooltip={t('common.share')}
      >
        <Share size={20} strokeWidth={1.8} />
      </button>

      {more}
    </div>
  )
}

export function FeedItem({
  repository,
  onTopicSelect,
}: {
  repository: Repository
  onTopicSelect?: (topic: string) => void
}) {
  const { db, currentUser, userById, subscriptionsForCurrentUser, toggleReadingList, togglePostLike, togglePostRepost, plansForRepository } = useAppStore()
  const { t, formatRelative, formatDate, formatCurrency } = useI18n()
  const { openSubscribe } = useSubscribeModal()
  const { toast } = useToast()

  const publisher = userById(repository.publisherId)
  const entitled = getEntitledSubscription(subscriptionsForCurrentUser(), currentUser.id, repository.id)
  const isOwner = repository.publisherId === currentUser.id
  const inReadingList = db.readingList.some((item) => item.userId === currentUser.id && item.repositoryId === repository.id)
  const displayTitle = repository.displayTitle || repository.name
  const activity = getRepositoryActivity(repository, db.commits)
  const fallbackPreview = repository.description ? '' : extractReadmePreview(repository.readme)
  const cardDescription = repository.description || fallbackPreview
  const updatedDate = activity.date ?? repository.updatedAt
  const readmeImage = extractMeaningfulImage(repository.readme)
  const coverCandidates = [repository.coverImage, readmeImage?.src].filter(
    (source, index, list): source is string => Boolean(source) && list.indexOf(source) === index,
  )
  const [coverIndex, setCoverIndex] = useState(0)
  const [moreOpen, setMoreOpen] = useState(false)
  const moreWrapRef = useRef<HTMLDivElement>(null)
  const moreButtonRef = useRef<HTMLButtonElement>(null)
  const coverSrc = coverCandidates[coverIndex] ?? null
  const topics = repository.topics.slice(0, 2)
  const discussionCount = db.discussions.filter((discussion) => discussion.repositoryId === repository.id).length
  const postInteraction = db.postInteractions.find((interaction) => interaction.repositoryId === repository.id)
  const liked = postInteraction?.likedUserIds.includes(currentUser.id) ?? false
  const reposted = postInteraction?.repostedUserIds.includes(currentUser.id) ?? false
  const likeCount = postInteraction?.likeCount ?? 0
  const repostCount = postInteraction?.repostCount ?? 0
  const plan = plansForRepository(repository.id).find((item) => item.billingCycle === 'monthly' && item.isActive)
    ?? plansForRepository(repository.id).find((item) => item.isActive)
  const price = plan ? `${formatCurrency(plan.price, plan.currency)} ${plan.billingCycle === 'monthly' ? t('common.perMonth') : t('common.perYear')}` : ''
  const repositoryHref = `/r/${repository.slug}`
  const discussionHref = `/r/${repository.slug}?tab=discussions`
  const fullTime = formatDate(updatedDate, { dateStyle: 'medium', timeStyle: 'short' })

  const sameIdentity = Boolean(
    publisher?.name && publisher?.username &&
    publisher.name.toLowerCase().replace(/\s+/g, '') === publisher.username.toLowerCase().replace(/\s+/g, ''),
  )

  const repositoryUrl = `${window.location.origin}${repositoryHref}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(repositoryUrl)
      toast(t('toast.linkCopied'), 'success')
    } catch {
      toast(t('toast.copyFailed'), 'error')
    }
  }

  const toggleSaved = () => {
    toggleReadingList(repository.id)
    toast(inReadingList ? t('toast.readingRemoved') : t('toast.readingAdded'), 'success')
  }

  const toggleLike = () => {
    togglePostLike(repository.id)
    toast(liked ? t('toast.unliked') : t('toast.liked'), 'success')
  }

  const toggleRepost = () => {
    togglePostRepost(repository.id)
    toast(reposted ? t('toast.repostRemoved') : t('toast.reposted'), 'success')
  }

  const statusLabel = isOwner
    ? t('common.owner')
    : entitled
      ? t('common.subscribed')
      : repository.accessModel === 'paid'
        ? `${t('common.paid')}${price ? ` · ${price}` : ''}`
        : t('common.free')

  useEffect(() => {
    if (!moreOpen) return
    const closeOnOutside = (event: PointerEvent) => {
      if (!moreWrapRef.current?.contains(event.target as Node)) setMoreOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false)
        moreButtonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', closeOnOutside)
    document.addEventListener('keydown', closeOnEscape)
    const frame = requestAnimationFrame(() => {
      moreWrapRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus()
    })
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside)
      document.removeEventListener('keydown', closeOnEscape)
      cancelAnimationFrame(frame)
    }
  }, [moreOpen])

  const closeMore = () => setMoreOpen(false)

  const moreMenu = (
    <div className="bfeed-post__more-wrap" ref={moreWrapRef}>
      <button
        ref={moreButtonRef}
        type="button"
        className={`bfeed-post__action ${moreOpen ? 'is-active' : ''}`}
        onClick={() => setMoreOpen((open) => !open)}
        aria-label={t('feed.more')}
        title={t('feed.more')}
        data-tooltip={t('feed.more')}
        aria-haspopup="menu"
        aria-expanded={moreOpen}
      >
        <Ellipsis size={20} strokeWidth={1.8} />
      </button>
      {moreOpen ? (
        <div className="bfeed-post__more-panel" role="menu" aria-label={t('feed.more')}>
          <Link to={repositoryHref} role="menuitem" onClick={closeMore}>
            <ExternalLink size={16} />{t('feed.openRepository')}
          </Link>
          <button type="button" role="menuitem" onClick={() => { copyLink(); closeMore() }}>
            <Copy size={16} />{t('common.copyLink')}
          </button>
          <Link to={`/publishers/${publisher?.username}`} role="menuitem" onClick={closeMore}>
            <User size={16} />{t('common.viewPublisher')}
          </Link>
          <div className="bfeed-post__menu-separator" role="separator" />
          <button type="button" role="menuitem" onClick={() => { toggleSaved(); closeMore() }}>
            <Bookmark size={16} fill={inReadingList ? 'currentColor' : 'none'} />
            {inReadingList ? t('reader.removeFromList') : t('reader.saveToList')}
          </button>
          {repository.accessModel === 'paid' && !entitled && !isOwner ? (
            <button type="button" role="menuitem" onClick={() => { closeMore(); openSubscribe(repository.id) }}>
              <Lock size={16} />{t('common.subscribe')}
            </button>
          ) : null}
          <div className="bfeed-post__menu-separator" role="separator" />
          <button type="button" role="menuitem" disabled aria-disabled="true">
            <EyeOff size={16} />{t('feed.more.hide')}<span className="bfeed-post__menu-soon">{t('common.soon')}</span>
          </button>
          <button type="button" role="menuitem" disabled aria-disabled="true">
            <VolumeX size={16} />{t('feed.more.mute')}<span className="bfeed-post__menu-soon">{t('common.soon')}</span>
          </button>
          <button type="button" role="menuitem" disabled aria-disabled="true">
            <Flag size={16} />{t('feed.more.report')}<span className="bfeed-post__menu-soon">{t('common.soon')}</span>
          </button>
        </div>
      ) : null}
    </div>
  )

  return (
    <article className="bfeed-post">
      <PostAvatar publisher={publisher} />

      <div className="bfeed-post__content">
        <AuthorMeta
          publisher={publisher}
          sameIdentity={sameIdentity}
          time={formatRelative(updatedDate)}
          fullTime={fullTime}
        />

        <RepositoryPreviewCard
          repository={repository}
          title={displayTitle}
          description={cardDescription}
          coverSrc={coverSrc}
          onCoverError={() => setCoverIndex((index) => index + 1)}
        />

        <RepositoryActivity activity={activity} href={repositoryHref} />

        <div className="bfeed-post__taxonomy">
          {topics.length ? (
            <div className="bfeed-post__topics">
              {topics.map((topic) => (
                onTopicSelect ? (
                  <button key={topic} type="button" className="bfeed-post__topic" onClick={() => onTopicSelect(topic)}>
                    <span>#</span>{topic}
                  </button>
                ) : (
                  <Link key={topic} to={`/search?q=${encodeURIComponent(topic)}`} className="bfeed-post__topic">
                    <span>#</span>{topic}
                  </Link>
                )
              ))}
            </div>
          ) : <span />}
          <span className={`bfeed-post__status bfeed-post__status--${isOwner ? 'owner' : entitled ? 'subscribed' : repository.accessModel}`}>
            {repository.accessModel === 'paid' && !entitled && !isOwner ? <Lock size={10} /> : null}
            {statusLabel}
          </span>
        </div>

        <PostActions
          discussionCount={discussionCount}
          discussionHref={discussionHref}
          reposted={reposted}
          repostCount={repostCount}
          liked={liked}
          likeCount={likeCount}
          saved={inReadingList}
          onRepost={toggleRepost}
          onLike={toggleLike}
          onSave={toggleSaved}
          onShare={copyLink}
          more={moreMenu}
        />
      </div>
    </article>
  )
}

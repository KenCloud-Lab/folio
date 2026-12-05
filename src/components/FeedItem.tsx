import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRight,
  BookmarkSimple,
  Check,
  Copy,
  DotsThree,
  Lock,
  Plus,
  ShareNetwork,
  Users,
} from '@phosphor-icons/react'
import type { Repository } from '../mock/types'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useSubscribeModal } from './SubscribeDialog'
import { useToast } from './ui'
import { getEntitledSubscription } from '../lib/access'
import { extractMeaningfulImage, extractReadmePreview } from '../lib/text'

export function FeedItem({
  repository,
  onTopicSelect,
}: {
  repository: Repository
  onTopicSelect?: (topic: string) => void
}) {
  const { db, currentUser, userById, subscriptionsForCurrentUser, toggleReadingList, plansForRepository } = useAppStore()
  const { t, formatRelative, formatCurrency } = useI18n()
  const { openSubscribe } = useSubscribeModal()
  const { toast } = useToast()

  const publisher = userById(repository.publisherId)
  const entitled = getEntitledSubscription(subscriptionsForCurrentUser(), currentUser.id, repository.id)
  const isOwner = repository.publisherId === currentUser.id
  const inReadingList = db.readingList.some((item) => item.userId === currentUser.id && item.repositoryId === repository.id)
  const displayTitle = repository.displayTitle || repository.name
  const preview = extractReadmePreview(repository.readme, repository.description)
  const readmeImage = extractMeaningfulImage(repository.readme)
  const [imageFailed, setImageFailed] = useState(false)
  const image = readmeImage && !imageFailed ? readmeImage : null
  const topics = repository.topics.slice(0, 2)
  const plan = plansForRepository(repository.id).find((item) => item.billingCycle === 'monthly' && item.isActive)
    ?? plansForRepository(repository.id).find((item) => item.isActive)
  const price = plan ? `${formatCurrency(plan.price, plan.currency)} ${plan.billingCycle === 'monthly' ? t('common.perMonth') : t('common.perYear')}` : ''

  const sameIdentity = Boolean(
    publisher?.name && publisher?.username &&
    publisher.name.toLowerCase().replace(/\s+/g, '') === publisher.username.toLowerCase().replace(/\s+/g, ''),
  )

  const repositoryUrl = `${window.location.origin}/r/${repository.slug}`

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(repositoryUrl)
      toast(t('toast.linkCopied'), 'success')
    } catch {
      toast(t('toast.copyFailed'), 'error')
    }
  }

  const shareRepository = () => {
    // Sharing in this prototype copies the canonical repository URL; native
    // share sheets are intentionally avoided so the action is predictable.
    copyLink()
  }

  const toggleSaved = () => {
    toggleReadingList(repository.id)
    toast(inReadingList ? t('toast.readingRemoved') : t('toast.readingAdded'), 'success')
  }

  const statusLabel = isOwner
    ? t('common.owner')
    : entitled
      ? t('common.subscribed')
      : repository.accessModel === 'paid'
        ? `${t('common.paid')}${price ? ` · ${price}` : ''}`
        : t('common.free')

  return (
    <article className="bfeed-item">
      <header className="bfeed-item__head">
        <Link to={`/publishers/${publisher?.username}`} className="bfeed-item__avatar">
          <img src={publisher?.avatar} alt="" />
        </Link>
        <div className="bfeed-item__byline">
          <Link to={`/publishers/${publisher?.username}`} className="bfeed-item__publisher">{publisher?.name}</Link>
          {sameIdentity ? null : <span className="bfeed-item__handle">@{publisher?.username}</span>}
          <span className="bfeed-item__dot">·</span>
          <span className="bfeed-item__time" title={t('reader.updated', { date: formatRelative(repository.updatedAt) })}>
            {formatRelative(repository.updatedAt)}
          </span>
        </div>
        <details className="bfeed-item__more">
          <summary aria-label={t('reader.more')} title={t('reader.more')}><DotsThree size={18} weight="bold" /></summary>
          <div className="bfeed-item__menu">
            <button type="button" onClick={(event) => { toggleSaved(); event.currentTarget.closest('details')?.removeAttribute('open') }}>
              <BookmarkSimple size={14} weight={inReadingList ? 'fill' : 'regular'} />
              {inReadingList ? t('reader.removeFromList') : t('reader.saveToList')}
            </button>
            <button type="button" onClick={(event) => { copyLink(); event.currentTarget.closest('details')?.removeAttribute('open') }}>
              <Copy size={14} />{t('common.copyLink')}
            </button>
            <Link to={`/publishers/${publisher?.username}`}>
              <Users size={14} />{t('common.viewPublisher')}
            </Link>
          </div>
        </details>
      </header>

      <Link to={`/r/${repository.slug}`} className="bfeed-item__body">
        <h2 className="bfeed-item__title">{displayTitle}</h2>
        {repository.description ? <p className="bfeed-item__desc">{repository.description}</p> : null}
        {preview && !image ? <p className="bfeed-item__excerpt">{preview}</p> : null}
        {image ? (
          <img
            className="bfeed-item__media"
            src={image.src}
            alt={image.alt}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
          />
        ) : null}
      </Link>

      <div className="bfeed-item__activity">
        {repository.commitCount > 0 ? <span>{repository.commitCount} {t('common.commitsShort')}</span> : null}
        {displayTitle !== repository.name ? (
          <code>{publisher?.username}/{repository.name}</code>
        ) : null}
      </div>

      <footer className="bfeed-item__foot">
        <div className="bfeed-item__topics">
          {topics.map((topic) => (
            onTopicSelect ? (
              <button key={topic} type="button" className="bfeed-topic" onClick={() => onTopicSelect(topic)}>
                <span>#</span>{topic}
              </button>
            ) : (
              <Link key={topic} to={`/search?q=${encodeURIComponent(topic)}`} className="bfeed-topic">
                <span>#</span>{topic}
              </Link>
            )
          ))}
        </div>
        <div className="bfeed-item__actions">
          <span className={`bfeed-item__status bfeed-item__status--${isOwner ? 'owner' : entitled ? 'subscribed' : repository.accessModel}`}>
            {repository.accessModel === 'paid' && !entitled && !isOwner ? <Lock size={10} /> : null}
            {statusLabel}
          </span>
          <button type="button" className="bfeed-action" onClick={toggleSaved} aria-pressed={inReadingList} title={inReadingList ? t('reader.removeFromList') : t('reader.saveToList')}>
            <BookmarkSimple size={14} weight={inReadingList ? 'fill' : 'regular'} />
            <span>{inReadingList ? t('common.saved') : t('common.save')}</span>
          </button>
          <button type="button" className="bfeed-action" onClick={shareRepository} title={t('common.share')}>
            <ShareNetwork size={14} />
            <span>{t('common.share')}</span>
          </button>
          {isOwner || entitled || repository.accessModel === 'free' ? (
            <Link to={`/r/${repository.slug}`} className="bfeed-action bfeed-action--read">
              {entitled ? <Check size={13} /> : <ArrowUpRight size={13} />}
              <span>{t('common.read')}</span>
            </Link>
          ) : (
            <button type="button" className="bfeed-action bfeed-action--subscribe" onClick={() => openSubscribe(repository.id)}>
              <Plus size={13} />
              <span>{t('common.subscribe')}</span>
            </button>
          )}
        </div>
      </footer>
    </article>
  )
}

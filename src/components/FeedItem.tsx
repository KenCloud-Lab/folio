import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookmarkSimple, Check, Copy, DotsThree, Lock, Plus, Users } from '@phosphor-icons/react'
import type { Repository } from '../mock/types'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useSubscribeModal } from './SubscribeDialog'
import { Badge, useToast } from './ui'
import { getEntitledSubscription } from '../lib/access'
import { excerptFromMarkdown, extractFirstImage } from '../lib/text'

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
  const excerpt = excerptFromMarkdown(repository.readme, 230)
  const readmeImage = extractFirstImage(repository.readme)
  const cover = repository.coverImage ? { src: repository.coverImage, alt: repository.name } : null
  const primaryImage = readmeImage ?? cover
  const [imageFailed, setImageFailed] = useState(false)
  const image = imageFailed && cover && primaryImage?.src !== cover.src ? cover : primaryImage
  const plan = plansForRepository(repository.id).find((item) => item.billingCycle === 'monthly' && item.isActive)
    ?? plansForRepository(repository.id).find((item) => item.isActive)
  const price = plan ? `${formatCurrency(plan.price, plan.currency)} ${plan.billingCycle === 'monthly' ? t('common.perMonth') : t('common.perYear')}` : ''

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/r/${repository.slug}`)
      toast(t('toast.linkCopied'), 'success')
    } catch {
      toast(t('toast.copyFailed'), 'error')
    }
  }

  const toggleSaved = () => {
    toggleReadingList(repository.id)
    toast(inReadingList ? t('toast.readingRemoved') : t('toast.readingAdded'), 'success')
  }

  return (
    <article className="bfeed-item">
      <header className="bfeed-item__head">
        <Link to={`/publishers/${publisher?.username}`} className="bfeed-item__avatar">
          <img src={publisher?.avatar} alt="" />
        </Link>
        <div className="bfeed-item__byline">
          <Link to={`/publishers/${publisher?.username}`} className="bfeed-item__publisher">{publisher?.name}</Link>
          <span className="bfeed-item__handle">@{publisher?.username}</span>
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
        <h2 className="bfeed-item__title">{repository.name}</h2>
        <p className="bfeed-item__desc">{repository.description}</p>
        {excerpt ? <p className={`bfeed-item__excerpt ${image ? 'bfeed-item__excerpt--media' : ''}`}>{excerpt}</p> : null}
        {image ? (
          <img
            className="bfeed-item__media"
            src={image.src}
            alt={image.alt}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : null}
      </Link>

      <footer className="bfeed-item__foot">
        <div className="bfeed-item__topics">
          {repository.topics.slice(0, 3).map((topic) => (
            onTopicSelect ? (
              <button key={topic} type="button" className="topic-chip topic-chip--sm" onClick={() => onTopicSelect(topic)}>
                {topic}
              </button>
            ) : (
              <Link key={topic} to={`/search?q=${encodeURIComponent(topic)}`} className="topic-chip topic-chip--sm">
                {topic}
              </Link>
            )
          ))}
        </div>
        <div className="bfeed-item__meta">
          <span className={`bfeed-item__access ${repository.accessModel === 'paid' ? 'bfeed-item__access--paid' : 'bfeed-item__access--free'}`}>
            {repository.accessModel === 'paid' ? (
              <>
                <Lock size={11} />
                {t('common.paid')}
                {price ? <span className="bfeed-item__price">· {price}</span> : null}
              </>
            ) : (
              <>
                <Check size={11} />
                {t('common.free')}
              </>
            )}
          </span>
          {isOwner ? (
            <Link to={`/r/${repository.slug}`} className="button button--ghost button--sm">{t('common.read')}</Link>
          ) : entitled ? (
            <>
              <Badge variant="success">{t('common.subscribed')}</Badge>
              <Link to={`/r/${repository.slug}`} className="button button--ghost button--sm">{t('common.read')}</Link>
            </>
          ) : repository.accessModel === 'paid' ? (
            <button type="button" className="button button--primary button--sm" onClick={() => openSubscribe(repository.id)}>
              <Plus size={12} />{t('common.subscribe')}
            </button>
          ) : (
            <Link to={`/r/${repository.slug}`} className="button button--secondary button--sm">{t('common.read')}</Link>
          )}
        </div>
      </footer>
    </article>
  )
}

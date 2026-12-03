import { Link, useParams } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarBlank,
  Check,
  Compass,
  Globe,
  MapPin,
  Plus,
  ShareNetwork,
  Users,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { Avatar, Badge, Button, EmptyState, PageHeader, useToast } from '../components/ui'
import { RepositoryCard } from '../components/RepositoryCard'

export function PublisherPage() {
  const { username = '' } = useParams()
  const { db, currentUser, userById, followingPublisherIds, toggleFollowPublisher } = useAppStore()
  const { t, formatDate, formatNumber } = useI18n()
  const { toast } = useToast()
  const publisher = db.users.find((user) => user.username === username)
  if (!publisher) {
    return (
      <div className="page-stack">
        <EmptyState
          icon={<Users size={26} />}
          title={t('error.publisherNotFound')}
          body={t('error.publisherNotFoundBody')}
          action={<Link to="/" className="button button--secondary">{t('error.goHome')}</Link>}
        />
      </div>
    )
  }
  const repositories = db.repositories.filter(
    (repository) =>
      repository.publisherId === publisher.id &&
      repository.visibility === 'public' &&
      repository.status === 'published',
  )
  const stats = db.publisherStats.find((item) => item.userId === publisher.id)
  const isFollowing = followingPublisherIds.includes(publisher.id)
  const isSelf = publisher.id === currentUser.id
  const totalSubscribers = repositories.reduce((sum, repository) => sum + repository.subscriberCount, 0)
  const totalReads = repositories.reduce((sum, repository) => sum + repository.stats.readers, 0)

  const onFollow = () => {
    toggleFollowPublisher(publisher.id)
    toast(
      isFollowing ? t('toast.unfollowed', { name: publisher.name }) : t('toast.followed', { name: publisher.name }),
      'success',
    )
  }

  const shareProfile = async () => {
    const url = window.location.href
    try {
      if (navigator.share) {
        await navigator.share({ title: publisher.name, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast(t('toast.linkCopied'), 'success')
      }
    } catch {
      // Share sheets can be dismissed; nothing else to do.
    }
  }

  return (
    <div className="page-stack publisher-page">
      <div className="publisher-banner">
        <div className="publisher-banner__pattern" aria-hidden="true" />
      </div>
      <div className="publisher-head">
        <div className="publisher-head__avatar"><Avatar src={publisher.avatar} name={publisher.name} size="2xl" /></div>
        <div className="publisher-head__main">
          <div className="publisher-head__title-row">
            <div>
              <span className="kicker">{t('publisher.title')}</span>
              <h1>{publisher.name}</h1>
              <p className="publisher-head__handle">@{publisher.username}</p>
            </div>
            <div className="publisher-head__actions">
              <button type="button" className="button button--secondary button--sm" onClick={shareProfile}>
                <ShareNetwork size={14} />
                {t('reader.share')}
              </button>
              {isSelf ? (
                <>
                  <Badge variant="accent">{t('common.you')}</Badge>
                  <Link to="/studio" className="button button--secondary button--sm">
                    {t('reader.managePublication')}
                  </Link>
                </>
              ) : (
                <Button
                  variant={isFollowing ? 'secondary' : 'primary'}
                  size="md"
                  onClick={onFollow}
                  iconLeft={isFollowing ? <Check size={16} /> : <Plus size={16} />}
                >
                  {isFollowing ? t('publisher.following') : t('publisher.follow')}
                </Button>
              )}
            </div>
          </div>
          <p className="publisher-head__bio">{publisher.bio}</p>
          <div className="publisher-head__meta">
            <span><MapPin size={15} />{publisher.location}</span>
            <a href={publisher.website} target="_blank" rel="noreferrer">
              <Globe size={15} />{publisher.website.replace(/^https?:\/\//, '')}
              <ArrowUpRight size={13} />
            </a>
            <span><CalendarBlank size={15} />{t('publisher.joined', { date: formatDate(publisher.joinedAt, { month: 'long', year: 'numeric' }) })}</span>
          </div>
        </div>
      </div>

      <div className="publisher-stats">
        <div className="publisher-stat">
          <strong>{formatNumber(stats?.followers ?? 0)}</strong>
          <span>{t('publisher.followers')}</span>
        </div>
        <div className="publisher-stat">
          <strong>{formatNumber(totalSubscribers)}</strong>
          <span>{t('publisher.subscribers')}</span>
        </div>
        <div className="publisher-stat">
          <strong>{repositories.length}</strong>
          <span>{t('publisher.publications')}</span>
        </div>
        <div className="publisher-stat">
          <strong>{formatNumber(totalReads)}</strong>
          <span>{t('publisher.totalReads')}</span>
        </div>
      </div>

      <div className="publisher-body">
        <section className="publisher-publications">
          <PageHeader
            eyebrow={t('publisher.allPublications')}
            title={t('publisher.publications')}
            subtitle={repositories.length === 1 ? t('publisher.publicationsCountOne') : t('publisher.publicationsCount', { count: repositories.length })}
          />
          {repositories.length > 0 ? (
            <div className="repository-grid repository-grid--publisher">
              {repositories.map((repository) => (
                <RepositoryCard key={repository.id} repository={repository} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<Compass size={26} />}
              title={t('publisher.emptyRepos')}
              body={t('publisher.emptyReposBody')}
              action={<Link to="/" className="button button--secondary">{t('nav.discover')}</Link>}
            />
          )}
        </section>
        <aside className="publisher-aside">
          <div className="panel publisher-note">
            <Users size={20} />
            <h3>{t('publisher.noteFollow')}</h3>
            <p>{t('publisher.noteFollowBody')}</p>
          </div>
          {isSelf ? <p className="publisher-own-note">{t('publisher.ownProfile')}</p> : null}
          <div className="panel publisher-mini-stats">
            <div className="rail-card__heading">
              <span>{t('publisher.about')}</span>
            </div>
            <dl className="mini-dl">
              <div><dt>{t('publisher.followers')}</dt><dd>{formatNumber(stats?.followers ?? 0)}</dd></div>
              <div><dt>{t('publisher.subscribers')}</dt><dd>{formatNumber(totalSubscribers)}</dd></div>
              <div><dt>{t('publisher.totalReads')}</dt><dd>{formatNumber(totalReads)}</dd></div>
              <div><dt>{t('publisher.publications')}</dt><dd>{repositories.length}</dd></div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  )
}

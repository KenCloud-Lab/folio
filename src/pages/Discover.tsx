import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  BookmarkSimple,
  Check,
  GitBranch,
  GitCommit,
  Lock,
  LockOpen,
  MagnifyingGlass,
  Plus,
  Users,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { useSubscribeModal } from '../components/SubscribeDialog'
import { Badge, EmptyState, useToast } from '../components/ui'
import { getEntitledSubscription, resolveAccessBoundary, isWithinFreeWindow } from '../lib/access'
import { excerptFromMarkdown } from '../lib/text'

type FeedTab = 'recommended' | 'popular' | 'latest' | 'updated'
type AccessFilter = 'all' | 'free' | 'paid'

const FEED_TABS: Array<{ id: FeedTab; key: string }> = [
  { id: 'recommended', key: 'discover.tabRecommended' },
  { id: 'popular', key: 'discover.tabPopular' },
  { id: 'latest', key: 'discover.tabLatest' },
  { id: 'updated', key: 'discover.tabUpdated' },
]

export function DiscoverPage() {
  const {
    db,
    currentUser,
    userById,
    subscriptionsForCurrentUser,
    toggleReadingList,
    followingPublisherIds,
    toggleFollowPublisher,
    policyForRepository,
    commitsForRepository,
  } = useAppStore()
  const { t, formatDate, formatRelative, formatNumber } = useI18n()
  const { openSubscribe } = useSubscribeModal()
  const { toast } = useToast()
  const [tab, setTab] = useState<FeedTab>('recommended')
  const [topic, setTopic] = useState('')
  const [access, setAccess] = useState<AccessFilter>('all')

  const publicRepos = useMemo(
    () => db.repositories.filter((repository) => repository.visibility === 'public' && repository.status === 'published'),
    [db.repositories],
  )
  const topics = useMemo(() => {
    const counts = new Map<string, number>()
    publicRepos.forEach((repository) => repository.topics.forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1)))
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [publicRepos])
  const publishers = useMemo(
    () => db.users.filter((user) => user.role !== 'reader'),
    [db.users],
  )

  const feed = useMemo(() => {
    let list = publicRepos.filter((repository) =>
      (access === 'all' || repository.accessModel === access) &&
      (!topic || repository.topics.includes(topic)),
    )
    if (tab === 'popular') list = [...list].sort((a, b) => b.subscriberCount - a.subscriberCount)
    else if (tab === 'latest') list = [...list].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    else if (tab === 'updated') list = [...list].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    else list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.stats.readers - a.stats.readers)
    return list
  }, [publicRepos, access, topic, tab])

  const currentSubscriptions = subscriptionsForCurrentUser()
  const readingListIds = new Set(db.readingList.filter((item) => item.userId === currentUser.id).map((item) => item.repositoryId))
  const topPublishers = [...publishers]
    .map((publisher) => ({
      publisher,
      subscribers: publicRepos.filter((repository) => repository.publisherId === publisher.id).reduce((sum, repository) => sum + repository.subscriberCount, 0),
      repos: publicRepos.filter((repository) => repository.publisherId === publisher.id).length,
    }))
    .sort((a, b) => b.subscribers - a.subscribers)
    .slice(0, 5)
  const popularRepos = [...publicRepos].sort((a, b) => b.subscriberCount - a.subscriberCount).slice(0, 5)
  const recentlyUpdated = [...publicRepos].sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 5)

  const toggleFollow = (publisherId: string, name: string) => {
    const following = followingPublisherIds.includes(publisherId)
    toggleFollowPublisher(publisherId)
    toast(following ? t('toast.unfollowed', { name }) : t('toast.followed', { name }), 'success')
  }

  return (
    <div className="discover-page">
      <div className="discover-grid">
        <section className="discover-feed" aria-label={t('nav.discover')}>
          <header className="discover-header">
            <div>
              <h1>{t('discover.feedTitle')}</h1>
              <p>{t('discover.subtitleSimple')}</p>
            </div>
            <div className="segmented segmented--xs">
              {(['all', 'free', 'paid'] as AccessFilter[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`segmented__item ${access === value ? 'segmented__item--active' : ''}`}
                  onClick={() => setAccess(value)}
                >
                  {value === 'all' ? t('common.all') : value === 'free' ? t('common.free') : t('common.paid')}
                </button>
              ))}
            </div>
          </header>

          <div className="feed-tabs" role="tablist" aria-label={t('discover.feedTabs')}>
            {FEED_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                className={`feed-tabs__item ${tab === item.id ? 'feed-tabs__item--active' : ''}`}
                onClick={() => setTab(item.id)}
              >
                {t(item.key)}
              </button>
            ))}
          </div>

          <div className="feed-topics">
            <button
              type="button"
              className={`topic-chip topic-chip--sm ${!topic ? 'topic-chip--active' : ''}`}
              onClick={() => setTopic('')}
            >
              {t('discover.allTopics')}
            </button>
            {topics.slice(0, 12).map(([item, count]) => (
              <button
                key={item}
                type="button"
                className={`topic-chip topic-chip--sm ${topic === item ? 'topic-chip--active' : ''}`}
                onClick={() => setTopic(topic === item ? '' : item)}
              >
                {item}
                <span className="topic-chip__count">{count}</span>
              </button>
            ))}
          </div>

          {feed.length ? (
            <div className="feed-list">
              {feed.map((repository) => {
                const publisher = userById(repository.publisherId)
                const boundary = resolveAccessBoundary(repository, policyForRepository(repository.id), commitsForRepository(repository.id))
                const entitled = getEntitledSubscription(currentSubscriptions, currentUser.id, repository.id)
                const isOwner = repository.publisherId === currentUser.id
                const inList = readingListIds.has(repository.id)
                const freeCommits = commitsForRepository(repository.id).filter((commit) => isWithinFreeWindow(commit.committedAt, boundary)).length
                return (
                  <article className="feed-item" key={repository.id}>
                    <div className="feed-item__head">
                      <Link to={`/publishers/${publisher?.username}`} className="feed-item__avatar">
                        <img src={publisher?.avatar} alt="" />
                      </Link>
                      <div className="feed-item__byline">
                        <Link to={`/publishers/${publisher?.username}`} className="feed-item__publisher">{publisher?.name}</Link>
                        <span className="feed-item__handle">@{publisher?.username}</span>
                        <span className="dot-separator">·</span>
                        <span title={formatDate(repository.updatedAt)}>{formatRelative(repository.updatedAt)}</span>
                      </div>
                      <div className="feed-item__head-actions">
                        <Badge variant={repository.accessModel === 'paid' ? 'paid' : 'free'}>
                          {repository.accessModel === 'paid' ? t('common.paid') : t('common.free')}
                        </Badge>
                        <button
                          type="button"
                          className={`feed-bookmark ${inList ? 'feed-bookmark--active' : ''}`}
                          aria-label={inList ? t('reader.removeFromList') : t('reader.saveToList')}
                          title={inList ? t('reader.removeFromList') : t('reader.saveToList')}
                          onClick={() => {
                            toggleReadingList(repository.id)
                            toast(inList ? t('toast.readingRemoved') : t('toast.readingAdded'), 'success')
                          }}
                        >
                          <BookmarkSimple size={15} weight={inList ? 'fill' : 'regular'} />
                        </button>
                      </div>
                    </div>

                    <div className="feed-item__title-row">
                      <Link to={`/r/${repository.slug}`} className="feed-item__title">{repository.name}</Link>
                      <span className="feed-item__path">{repository.fullName}</span>
                    </div>
                    <p className="feed-item__description">{repository.description}</p>

                    <div className="feed-item__content">
                      <div className="feed-item__excerpt">
                        <span className="feed-item__excerpt-label">{t('discover.readmeExcerpt')}</span>
                        <p>{excerptFromMarkdown(repository.readme, 190)}</p>
                      </div>
                      {repository.coverImage && (repository.cardStyle === 'cover' || repository.cardStyle === 'data') ? (
                        <Link to={`/r/${repository.slug}`} className="feed-item__thumb" aria-label={repository.name}>
                          <img src={repository.coverImage} alt="" />
                        </Link>
                      ) : null}
                    </div>

                    <div className="feed-item__footer">
                      <div className="feed-item__topics">
                        {repository.topics.slice(0, 3).map((item) => (
                          <button key={item} type="button" className="topic-chip topic-chip--sm" onClick={() => setTopic(item)}>
                            {item}
                          </button>
                        ))}
                      </div>
                      <div className="feed-item__stats">
                        <span><GitBranch size={13} />{repository.defaultBranch}</span>
                        <span><GitCommit size={13} />{formatNumber(repository.commitCount)}</span>
                        <span><Users size={13} />{formatNumber(repository.subscriberCount)}</span>
                        {repository.accessModel === 'paid' && boundary.iso ? (
                          <span className="feed-item__boundary">
                            <LockOpen size={13} />
                            {t('discover.freeThroughShort', { count: freeCommits })}
                          </span>
                        ) : (
                          <span className="feed-item__boundary feed-item__boundary--free">
                            <LockOpen size={13} />{t('discover.allFree')}
                          </span>
                        )}
                      </div>
                      <div className="feed-item__actions">
                        {isOwner ? (
                          <Link to={`/studio/repositories/${repository.slug}`} className="button button--ghost button--sm">
                            {t('common.owner')}
                          </Link>
                        ) : entitled ? (
                          <Link to={`/r/${repository.slug}`} className="button button--secondary button--sm">
                            <Check size={13} />{t('common.subscribed')}
                          </Link>
                        ) : repository.accessModel === 'free' ? (
                          <Link to={`/r/${repository.slug}`} className="button button--secondary button--sm">
                            {t('common.read')} <ArrowRight size={13} />
                          </Link>
                        ) : (
                          <button type="button" className="button button--primary button--sm" onClick={() => openSubscribe(repository.id)}>
                            <Plus size={13} />{t('common.subscribe')}
                          </button>
                        )}
                        <Link to={`/r/${repository.slug}`} className="feed-item__open" aria-label={t('discover.viewRepository')}>
                          <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ) : (
            <EmptyState
              icon={<MagnifyingGlass size={24} />}
              title={t('discover.noResults')}
              body={t('discover.noResultsBody')}
              action={
                <button type="button" className="button button--secondary button--sm" onClick={() => { setTopic(''); setAccess('all'); setTab('recommended') }}>
                  {t('discover.resetFilters')}
                </button>
              }
            />
          )}
        </section>

        <aside className="discover-rail">
          <section className="rail-block">
            <header className="rail-block__head"><span>{t('discover.trendingTopics')}</span></header>
            <div className="rail-topics">
              {topics.slice(0, 10).map(([item, count]) => (
                <button key={item} type="button" className="rail-topic" onClick={() => setTopic(item)}>
                  <span className="rail-topic__hash">#</span>
                  <span className="rail-topic__name">{item}</span>
                  <span className="rail-topic__count">{count}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="rail-block">
            <header className="rail-block__head">
              <span>{t('discover.popularPublishers')}</span>
              <Link to="/search">{t('common.viewAll')}</Link>
            </header>
            <div className="rail-people">
              {topPublishers.map(({ publisher, subscribers, repos }) => {
                const following = followingPublisherIds.includes(publisher.id)
                return (
                  <div className="rail-person" key={publisher.id}>
                    <Link to={`/publishers/${publisher.username}`} className="rail-person__main">
                      <img src={publisher.avatar} alt="" />
                      <span>
                        <strong>{publisher.name}</strong>
                        <small>{t('discover.publisherMeta', { repos, subscribers })}</small>
                      </span>
                    </Link>
                    {publisher.id !== currentUser.id ? (
                      <button
                        type="button"
                        className={`rail-follow ${following ? 'rail-follow--active' : ''}`}
                        onClick={() => toggleFollow(publisher.id, publisher.name)}
                        aria-label={following ? t('publisher.following') : t('publisher.follow')}
                        title={following ? t('publisher.following') : t('publisher.follow')}
                      >
                        {following ? <Check size={12} /> : <Plus size={12} />}
                      </button>
                    ) : null}
                  </div>
                )
              })}
            </div>
          </section>

          <section className="rail-block">
            <header className="rail-block__head"><span>{t('discover.popularRepositories')}</span></header>
            <div className="rail-repos">
              {popularRepos.map((repository, index) => (
                <Link to={`/r/${repository.slug}`} key={repository.id} className="rail-repo">
                  <span className="rail-repo__rank">{index + 1}</span>
                  <span className="rail-repo__main">
                    <strong>{repository.name}</strong>
                    <small>{userById(repository.publisherId)?.name}</small>
                  </span>
                  <span className="rail-repo__count">{formatNumber(repository.subscriberCount)}</span>
                </Link>
              ))}
            </div>
          </section>

          <section className="rail-block">
            <header className="rail-block__head"><span>{t('discover.recentlyUpdated')}</span></header>
            <div className="rail-updates">
              {recentlyUpdated.map((repository) => (
                <Link to={`/r/${repository.slug}`} key={repository.id} className="rail-update">
                  <img src={repository.avatar} alt="" />
                  <span className="rail-update__main">
                    <strong>{repository.name}</strong>
                    <small>{repository.latestCommit.message}</small>
                  </span>
                  <span className="rail-update__time">{formatRelative(repository.updatedAt)}</span>
                </Link>
              ))}
            </div>
          </section>

          <p className="rail-footnote">{t('discover.footerNote')}</p>
        </aside>
      </div>
    </div>
  )
}

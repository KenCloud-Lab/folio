import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Check,
  FunnelSimple,
  MagnifyingGlass,
  Plus,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { FeedItem } from '../components/FeedItem'
import { FeedTabs } from '../components/FeedTabs'
import { RailFooter } from '../components/RailFooter'
import { EmptyState, useToast } from '../components/ui'

type FeedSort = 'recommended' | 'popular' | 'latest'
type AccessFilter = 'all' | 'free' | 'paid'

export function DiscoverPage() {
  const {
    db,
    currentUser,
    userById,
    followingPublisherIds,
    toggleFollowPublisher,
  } = useAppStore()
  const { t, formatNumber } = useI18n()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [sort, setSort] = useState<FeedSort>('recommended')
  const [topic, setTopic] = useState('')
  const [access, setAccess] = useState<AccessFilter>('all')
  const [query, setQuery] = useState('')

  const publicRepos = useMemo(
    () => db.repositories.filter((repository) => repository.visibility === 'public' && repository.status === 'published'),
    [db.repositories],
  )
  const topics = useMemo(() => {
    const counts = new Map<string, number>()
    publicRepos.forEach((repository) => repository.topics.forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1)))
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [publicRepos])

  const feed = useMemo(() => {
    let list = publicRepos.filter((repository) =>
      (access === 'all' || repository.accessModel === access) &&
      (!topic || repository.topics.includes(topic)),
    )
    if (sort === 'popular') list = [...list].sort((a, b) => b.subscriberCount - a.subscriberCount)
    else if (sort === 'latest') list = [...list].sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
    else list = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || b.stats.readers - a.stats.readers)
    return list
  }, [publicRepos, access, topic, sort])

  const publishers = db.users.filter((user) => user.role !== 'reader' && user.id !== currentUser.id)
  const popularPublishers = publishers
    .map((publisher) => ({
      publisher,
      followers: db.publisherStats.find((stats) => stats.userId === publisher.id)?.followers ?? 0,
    }))
    .sort((a, b) => b.followers - a.followers)
    .slice(0, 4)
  const popularRepos = [...publicRepos].sort((a, b) => b.subscriberCount - a.subscriberCount).slice(0, 5)

  const closeFilter = (element: HTMLElement) => {
    element.closest('details')?.removeAttribute('open')
  }

  const toggleFollow = (publisherId: string, name: string) => {
    const following = followingPublisherIds.includes(publisherId)
    toggleFollowPublisher(publisherId)
    toast(following ? t('toast.unfollowed', { name }) : t('toast.followed', { name }), 'success')
  }

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault()
    const value = query.trim()
    if (value) navigate(`/search?q=${encodeURIComponent(value)}`)
  }

  const filter = (
    <details className="bfeed-filter">
      <summary>
        <FunnelSimple size={14} />
        {t('feed.filter')}
        {access !== 'all' || topic ? <span className="bfeed-filter__dot" /> : null}
      </summary>
      <div className="bfeed-filter__panel">
        <span className="bfeed-filter__label">{t('feed.sort')}</span>
        <div className="bfeed-filter__options">
          {(['recommended', 'popular', 'latest'] as FeedSort[]).map((value) => (
            <button
              key={value}
              type="button"
              className={sort === value ? 'is-active' : ''}
              onClick={(event) => {
                setSort(value)
                closeFilter(event.currentTarget)
              }}
            >
              {value === 'recommended' ? t('discover.tabRecommended') : value === 'popular' ? t('discover.tabPopular') : t('discover.tabLatest')}
            </button>
          ))}
        </div>
        <span className="bfeed-filter__label">{t('feed.access')}</span>
        <div className="bfeed-filter__options">
          {(['all', 'free', 'paid'] as AccessFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              className={access === value ? 'is-active' : ''}
              onClick={(event) => {
                setAccess(value)
                closeFilter(event.currentTarget)
              }}
            >
              {value === 'all' ? t('common.all') : value === 'free' ? t('common.free') : t('common.paid')}
            </button>
          ))}
        </div>
        <span className="bfeed-filter__label">{t('feed.topics')}</span>
        <div className="bfeed-filter__topics">
          {topics.slice(0, 8).map(([item, count]) => (
            <button
              key={item}
              type="button"
              className={topic === item ? 'is-active' : ''}
              onClick={(event) => {
                setTopic(topic === item ? '' : item)
                closeFilter(event.currentTarget)
              }}
            >
              {item}
              <span>{count}</span>
            </button>
          ))}
        </div>
      </div>
    </details>
  )

  return (
    <div className="bfeed-page">
      <main className="bfeed-main">
        <FeedTabs right={filter} />

        {topic ? (
          <div className="bfeed-topic-line">
            <span>{t('feed.topicLabel', { topic })}</span>
            <button type="button" onClick={() => setTopic('')}>
              <X size={12} />{t('feed.clearTopic')}
            </button>
          </div>
        ) : null}

        {feed.length ? (
          <div className="bfeed-list">
            {feed.map((repository) => (
              <FeedItem key={repository.id} repository={repository} onTopicSelect={setTopic} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<MagnifyingGlass size={22} />}
            title={t('discover.noResults')}
            body={t('discover.noResultsBody')}
            action={
              <button type="button" className="button button--secondary button--sm" onClick={() => { setTopic(''); setAccess('all'); setSort('recommended') }}>
                {t('discover.resetFilters')}
              </button>
            }
          />
        )}
      </main>

      <aside className="bfeed-rail" aria-label={t('discover.trendingTopics')}>
        <div className="bfeed-rail__card">
          <div className="bfeed-rail__body">
          <form className="bfeed-search" onSubmit={submitSearch} role="search">
            <MagnifyingGlass size={14} />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('feed.searchPlaceholder')}
              aria-label={t('feed.searchPlaceholder')}
            />
          </form>

          <section className="bfeed-rail__block">
            <h3>{t('discover.trendingTopics')}</h3>
            <div className="bfeed-rail__topics">
              {topics.slice(0, 6).map(([item, count]) => (
                <button key={item} type="button" onClick={() => setTopic(item)} className={topic === item ? 'is-active' : ''}>
                  <span className="bfeed-rail__hash">#</span>
                  <span className="bfeed-rail__name">{item}</span>
                  <span className="bfeed-rail__count">{count}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="bfeed-rail__block">
            <h3>{t('discover.popularPublishers')}</h3>
            <div className="bfeed-rail__people">
              {popularPublishers.map(({ publisher, followers }) => {
                const following = followingPublisherIds.includes(publisher.id)
                return (
                  <div className="bfeed-person" key={publisher.id}>
                    <Link to={`/publishers/${publisher.username}`} className="bfeed-person__main">
                      <img src={publisher.avatar} alt="" />
                      <span>
                        <strong>{publisher.name}</strong>
                        <small>{t('common.followers', { count: formatNumber(followers) })}</small>
                      </span>
                    </Link>
                    <button
                      type="button"
                      className={`bfeed-follow ${following ? 'bfeed-follow--on' : ''}`}
                      onClick={() => toggleFollow(publisher.id, publisher.name)}
                      aria-label={following ? t('publisher.following') : t('publisher.follow')}
                      title={following ? t('publisher.following') : t('publisher.follow')}
                    >
                      {following ? <Check size={12} /> : <Plus size={12} />}
                    </button>
                  </div>
                )
              })}
            </div>
          </section>

          <section className="bfeed-rail__block">
            <h3>{t('discover.popularRepositories')}</h3>
            <div className="bfeed-rail__repos">
              {popularRepos.map((repository) => (
                <Link to={`/r/${repository.slug}`} key={repository.id} className="bfeed-rail__repo">
                  <span className="bfeed-rail__repo-name">{repository.name}</span>
                  <span className="bfeed-rail__repo-meta">{userById(repository.publisherId)?.name}</span>
                </Link>
              ))}
            </div>
          </section>

                    </div>
          <RailFooter />
        </div>
      </aside>
    </div>
  )
}

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Check,
  MagnifyingGlass,
  Plus,
  X,
} from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { FeedItem } from '../components/FeedItem'
import { FeedTabs } from '../components/FeedTabs'
import { RailSearch } from '../components/RailSearch'
import { RailFooter } from '../components/RailFooter'
import { EmptyState, useToast } from '../components/ui'


export function DiscoverPage() {
  const {
    db,
    currentUser,
    userById,
    repositoryById,
    followingPublisherIds,
    toggleFollowPublisher,
  } = useAppStore()
  const { t, formatNumber } = useI18n()
  const { toast } = useToast()
  const [topic, setTopic] = useState('')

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
    return db.posts
      .filter((post) => !post.repostOfId)
      .filter((post) => {
        if (!topic) return true
        const repository = post.repositoryId ? repositoryById(post.repositoryId) : undefined
        return Boolean(repository?.topics.includes(topic))
      })
      .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
  }, [db.posts, topic, repositoryById])

  const publishers = db.users.filter((user) => user.role !== 'reader' && user.id !== currentUser.id)
  const popularPublishers = publishers
    .map((publisher) => ({
      publisher,
      reads: db.publisherStats.find((stats) => stats.userId === publisher.id)?.totalReads ?? 0,
    }))
    .sort((a, b) => b.reads - a.reads)
    .slice(0, 4)
  const popularRepos = [...publicRepos].sort((a, b) => b.subscriberCount - a.subscriberCount).slice(0, 5)

  const toggleFollow = (publisherId: string, name: string) => {
    const following = followingPublisherIds.includes(publisherId)
    toggleFollowPublisher(publisherId)
    toast(following ? t('toast.unfollowed', { name }) : t('toast.followed', { name }), 'success')
  }

  return (
    <div className="bfeed-page">
      <main className="bfeed-main">
        <FeedTabs />
        <p className="bfeed-context">{t('discover.context')}</p>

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
            {feed.map((post) => (
              <FeedItem key={post.id} post={post} onTopicSelect={setTopic} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<MagnifyingGlass size={22} />}
            title={t('discover.noResults')}
            body={t('discover.noResultsBody')}
            action={
              <button type="button" className="button button--secondary button--sm" onClick={() => setTopic('')}>
                {t('discover.resetFilters')}
              </button>
            }
          />
        )}
      </main>

      <aside className="bfeed-rail" aria-label={t('discover.trendingTopics')}>
        <div className="bfeed-rail__card">
          <div className="bfeed-rail__body">
          <RailSearch />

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
              {popularPublishers.map(({ publisher }) => {
                const following = followingPublisherIds.includes(publisher.id)
                const repoCount = db.repositories.filter((repository) => repository.publisherId === publisher.id).length
                return (
                  <div className="bfeed-person" key={publisher.id}>
                    <Link to={`/publishers/${publisher.username}`} className="bfeed-person__main">
                      <img src={publisher.avatar} alt="" />
                      <span>
                        <strong>{publisher.name}</strong>
                        <small>
                          @{publisher.username} · {t(repoCount === 1 ? 'feed.publisherRepositoryOne' : 'feed.publisherRepositories', { count: repoCount })}
                        </small>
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

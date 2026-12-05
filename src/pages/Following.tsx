import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, RssSimple, X } from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { FeedItem } from '../components/FeedItem'
import { FeedTabs } from '../components/FeedTabs'
import { RailFooter } from '../components/RailFooter'
import { RailSearch } from '../components/RailSearch'
import { EmptyState, buttonStyles, useToast } from '../components/ui'

export function FollowingPage() {
  const {
    db,
    currentUser,
    userById,
    repositoryById,
    followingPublisherIds,
    toggleFollowPublisher,
  } = useAppStore()
  const { t } = useI18n()
  const { toast } = useToast()
  const [topic, setTopic] = useState('')

  const followedIds = new Set(followingPublisherIds)
  const followingPublishers = db.users.filter((user) => followedIds.has(user.id))
  const publicRepos = useMemo(
    () => db.repositories.filter((repository) => repository.visibility === 'public' && repository.status === 'published'),
    [db.repositories],
  )
  const allTopics = useMemo(() => {
    const counts = new Map<string, number>()
    publicRepos.forEach((repository) => repository.topics.forEach((item) => counts.set(item, (counts.get(item) ?? 0) + 1)))
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [publicRepos])
  const feed = useMemo(
    () =>
      db.posts
        .filter((post) => followedIds.has(post.authorId))
        .filter((post) => {
          if (!topic) return true
          const original = post.repostOfId
            ? db.posts.find((item) => item.id === post.repostOfId)
            : post
          const repository = original?.repositoryId ? repositoryById(original.repositoryId) : undefined
          return Boolean(repository?.topics.includes(topic))
        })
        .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
    [db.posts, followingPublisherIds, topic, repositoryById],
  )

  const suggestedPublishers = db.users
    .filter((user) => user.role !== 'reader' && user.id !== currentUser.id && !followedIds.has(user.id))
    .slice(0, 3)
  const suggestedRepos = db.repositories
    .filter(
      (repository) =>
        repository.visibility === 'public' &&
        repository.status === 'published' &&
        !followedIds.has(repository.publisherId),
    )
    .sort((a, b) => b.subscriberCount - a.subscriberCount)
    .slice(0, 4)
  const toggleFollow = (publisherId: string, name: string) => {
    toggleFollowPublisher(publisherId)
    toast(t('toast.followed', { name }), 'success')
  }

  return (
    <div className="bfeed-page">
      <main className="bfeed-main">
        <FeedTabs />
        <p className="bfeed-context">{t('following.subtitle')}</p>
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
              <FeedItem key={post.id} post={post} />
            ))}
          </div>
        ) : followingPublishers.length && topic ? (
          <EmptyState
            icon={<RssSimple size={22} />}
            title={t('discover.noResults')}
            body={t('discover.noResultsBody')}
            action={<button type="button" className="button button--secondary button--sm" onClick={() => setTopic('')}>{t('feed.clearTopic')}</button>}
          />
        ) : (
          <EmptyState
            icon={<RssSimple size={22} />}
            title={t('feed.noFollowingTitle')}
            body={t('feed.noFollowingBody')}
            action={<Link to="/" className={buttonStyles('secondary', 'sm')}>{t('following.explore')}</Link>}
          />
        )}
      </main>

      <aside className="bfeed-rail">
        <div className="bfeed-rail__card">
          <div className="bfeed-rail__body">
        <RailSearch />
        <section className="bfeed-rail__block">
          <h3>{t('discover.trendingTopics')}</h3>
          <div className="bfeed-rail__topics">
            {allTopics.slice(0, 6).map(([item, count]) => (
              <button key={item} type="button" onClick={() => setTopic(topic === item ? '' : item)} className={topic === item ? 'is-active' : ''}>
                <span className="bfeed-rail__hash">#</span>
                <span className="bfeed-rail__name">{item}</span>
                <span className="bfeed-rail__count">{count}</span>
              </button>
            ))}
          </div>
        </section>

        {suggestedPublishers.length ? (
          <section className="bfeed-rail__block">
            <h3>{t('feed.suggestedPublishers')}</h3>
            <div className="bfeed-rail__people">
              {suggestedPublishers.map((publisher) => {
                const following = followedIds.has(publisher.id)
                return (
                  <div className="bfeed-person" key={publisher.id}>
                    <Link to={`/publishers/${publisher.username}`} className="bfeed-person__main">
                      <img src={publisher.avatar} alt="" />
                      <span>
                        <strong>{publisher.name}</strong>
                        <small>
                          @{publisher.username} · {t(
                            db.repositories.filter((repository) => repository.publisherId === publisher.id).length === 1
                              ? 'feed.publisherRepositoryOne'
                              : 'feed.publisherRepositories',
                            { count: db.repositories.filter((repository) => repository.publisherId === publisher.id).length },
                          )}
                        </small>
                      </span>
                    </Link>
                    <button
                      type="button"
                      className={`bfeed-follow ${following ? 'bfeed-follow--on' : ''}`}
                      onClick={() => toggleFollow(publisher.id, publisher.name)}
                      aria-label={t('publisher.follow')}
                      title={t('publisher.follow')}
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        ) : null}

        {suggestedRepos.length ? (
          <section className="bfeed-rail__block">
            <h3>{t('feed.suggestedRepositories')}</h3>
            <div className="bfeed-rail__repos">
              {suggestedRepos.map((repository) => (
                <Link to={`/r/${repository.slug}`} key={repository.id} className="bfeed-rail__repo">
                  <span className="bfeed-rail__repo-name">{repository.name}</span>
                  <span className="bfeed-rail__repo-meta">{userById(repository.publisherId)?.name}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}


                  </div>
          <RailFooter />
        </div>
      </aside>
    </div>
  )
}

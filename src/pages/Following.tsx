import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Plus, RssSimple } from '@phosphor-icons/react'
import { useAppStore } from '../store/AppStore'
import { useI18n } from '../i18n'
import { FeedItem } from '../components/FeedItem'
import { EmptyState, buttonStyles, useToast } from '../components/ui'

export function FollowingPage() {
  const {
    db,
    currentUser,
    userById,
    followingPublisherIds,
    toggleFollowPublisher,
  } = useAppStore()
  const { t } = useI18n()
  const { toast } = useToast()

  const followedIds = new Set(followingPublisherIds)
  const followingPublishers = db.users.filter((user) => followedIds.has(user.id))
  const feed = useMemo(
    () =>
      db.repositories
        .filter(
          (repository) =>
            repository.visibility === 'public' &&
            repository.status === 'published' &&
            followedIds.has(repository.publisherId),
        )
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)),
    [db.repositories, followingPublisherIds],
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
  const topicCounts = new Map<string, number>()
  feed.forEach((repository) => repository.topics.forEach((topic) => topicCounts.set(topic, (topicCounts.get(topic) ?? 0) + 1)))
  const topics = [...topicCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)

  const toggleFollow = (publisherId: string, name: string) => {
    toggleFollowPublisher(publisherId)
    toast(t('toast.followed', { name }), 'success')
  }

  return (
    <div className="bfeed-page">
      <main className="bfeed-main">
        <div className="bfeed-head bfeed-head--following">
          <div>
            <h1 className="bfeed-head__title">{t('following.title')}</h1>
            <p className="bfeed-head__meta">
              {t('feed.followingMeta', { publishers: followingPublishers.length, repos: feed.length })}
            </p>
          </div>
          <Link to="/" className="bfeed-head__link">
            {t('nav.discover')}
            <ArrowRight size={13} />
          </Link>
        </div>

        {feed.length ? (
          <div className="bfeed-list">
            {feed.map((repository) => (
              <FeedItem key={repository.id} repository={repository} />
            ))}
          </div>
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
                        <small>{t('discover.publisherMeta', {
                          repos: db.repositories.filter((repository) => repository.publisherId === publisher.id).length,
                          subscribers: db.repositories
                            .filter((repository) => repository.publisherId === publisher.id)
                            .reduce((sum, repository) => sum + repository.subscriberCount, 0),
                        })}</small>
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

        {topics.length ? (
          <section className="bfeed-rail__block">
            <h3>{t('discover.trendingTopics')}</h3>
            <div className="bfeed-rail__topics">
              {topics.map(([topic, count]) => (
                <Link key={topic} to={`/search?q=${encodeURIComponent(topic)}`} className="bfeed-rail__topic-link">
                  <span className="bfeed-rail__hash">#</span>
                  <span className="bfeed-rail__name">{topic}</span>
                  <span className="bfeed-rail__count">{count}</span>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {!suggestedPublishers.length && !suggestedRepos.length && !topics.length ? (
          <p className="bfeed-rail__empty">{t('feed.railEmpty')}</p>
        ) : null}

        <p className="bfeed-rail__note">{t('feed.followingNote')}</p>
      </aside>
    </div>
  )
}
